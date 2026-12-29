import { strFromU8, unzip, type UnzipFileInfo } from "fflate";
import { reduzirImagem } from "../imagem";
import { formatoDoArquivo, problemaDoArquivo, tituloDoNome } from "./regras";

export type DadosDoArquivo = {
  titulo: string; autor: string; genero: string; paginas: number | null; estimada: boolean; capa: Blob | null;
};

/** Mensagem que pode ir direto para a tela. */
export class ErroDeArquivo extends Error {}

const BYTES_POR_PAGINA = 2300; // cerca de 1.800 letras, mais as marcações do HTML
const LIMITE_INTERNO = 25 * 1024 * 1024; // contra zip que cresce demais ao abrir

function abrirZip(dados: Uint8Array, quais: (f: UnzipFileInfo) => boolean) {
  return new Promise<Record<string, Uint8Array>>((ok, falha) =>
    unzip(dados, { filter: (f) => f.originalSize < LIMITE_INTERNO && quais(f) }, (e, r) => (e ? falha(e) : ok(r))));
}

const xml = (dados: Uint8Array) => new DOMParser().parseFromString(strFromU8(dados), "application/xml");
const porNome = (raiz: Document | Element, nome: string) => [...raiz.getElementsByTagNameNS("*", nome)];
const texto = (raiz: Document, nome: string) =>
  porNome(raiz, nome).map((e) => e.textContent?.replace(/\s+/g, " ").trim() ?? "").filter(Boolean);

function caminhoNoZip(base: string, href: string) {
  const partes = base.split("/").slice(0, -1);
  for (const p of decodeURIComponent(href.split("#")[0]).split("/")) {
    if (p === "..") partes.pop();
    else if (p !== ".") partes.push(p);
  }
  return partes.join("/");
}

async function lerEpub(dados: Uint8Array): Promise<Partial<DadosDoArquivo>> {
  let bytesDeTexto = 0;
  const inicio = await abrirZip(dados, (f) => {
    if (/\.x?html?$/i.test(f.name)) bytesDeTexto += f.originalSize;
    return /^META-INF\/(container|encryption)\.xml$/.test(f.name) || f.name.endsWith(".opf");
  });

  // Fontes embaralhadas são comuns e não travam a leitura; qualquer outra cifra é DRM.
  const cifra = inicio["META-INF/encryption.xml"];
  if (cifra && porNome(xml(cifra), "EncryptionMethod").some((m) => !/(#RC|embedding)$/.test(m.getAttribute("Algorithm") ?? "")))
    throw new ErroDeArquivo("Esse livro tem proteção (DRM) e não abre no Devora.");

  const container = inicio["META-INF/container.xml"];
  const opfNome = container && porNome(xml(container), "rootfile")[0]?.getAttribute("full-path");
  if (!opfNome || !inicio[opfNome]) throw new ErroDeArquivo("Esse EPUB parece danificado.");
  const opf = xml(inicio[opfNome]);

  const itens = porNome(opf, "item");
  const idCapa = porNome(opf, "meta").find((m) => m.getAttribute("name") === "cover")?.getAttribute("content");
  const itemCapa =
    itens.find((i) => i.getAttribute("properties")?.split(" ").includes("cover-image")) ??
    itens.find((i) => idCapa && i.getAttribute("id") === idCapa) ??
    itens.find((i) => /cover|capa/i.test(i.getAttribute("id") ?? "") && i.getAttribute("media-type")?.startsWith("image/"));
  let capa: Blob | null = null;
  const tipo = itemCapa?.getAttribute("media-type") ?? "";
  if (itemCapa && /^image\/(jpeg|jpg|png|webp|gif)$/.test(tipo)) {
    try {
      const nome = caminhoNoZip(opfNome, itemCapa.getAttribute("href") ?? "");
      const achada = (await abrirZip(dados, (f) => f.name === nome))[nome];
      if (achada) capa = new Blob([achada as Uint8Array<ArrayBuffer>], { type: tipo });
    } catch {
      // Endereço de capa inválido não impede o livro de entrar.
    }
  }
  return {
    titulo: texto(opf, "title")[0], autor: texto(opf, "creator").join(", "), genero: texto(opf, "subject")[0], capa,
    paginas: bytesDeTexto ? Math.max(1, Math.round(bytesDeTexto / BYTES_POR_PAGINA)) : null, estimada: true,
  };
}

async function lerPdf(dados: Uint8Array): Promise<Partial<DadosDoArquivo>> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const tarefa = pdfjs.getDocument({ data: dados });
  try {
    const doc = await tarefa.promise;
    const info = (await doc.getMetadata().catch(() => null))?.info as { Title?: string; Author?: string; Subject?: string } | undefined;
    let capa: Blob | null = null;
    try {
      const pagina = await doc.getPage(1);
      const escala = 600 / pagina.getViewport({ scale: 1 }).width;
      const viewport = pagina.getViewport({ scale: escala });
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      await pagina.render({ canvas, viewport }).promise;
      capa = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.86));
    } catch {
      // Sem capa: a pessoa escolhe uma pronta.
    }
    return { titulo: info?.Title?.trim(), autor: info?.Author?.trim(), genero: info?.Subject?.trim(), paginas: doc.numPages, capa };
  } catch (e) {
    if (e instanceof Error && e.name === "PasswordException")
      throw new ErroDeArquivo("Esse PDF tem senha e não abre no Devora.");
    throw new ErroDeArquivo("Esse PDF parece danificado.");
  } finally {
    await tarefa.destroy();
  }
}

/** Lê o que houver no arquivo. O que não achar fica em branco para a pessoa preencher. */
export async function lerArquivo(arquivo: File): Promise<DadosDoArquivo> {
  const inicio = new Uint8Array(await arquivo.slice(0, 1024).arrayBuffer());
  const problema = problemaDoArquivo(arquivo.name, arquivo.size, inicio);
  if (problema) throw new ErroDeArquivo(problema);

  const formato = formatoDoArquivo(arquivo.name);
  let lido: Partial<DadosDoArquivo> = {};
  if (formato === "epub" || formato === "pdf") {
    const dados = new Uint8Array(await arquivo.arrayBuffer());
    try {
      lido = await (formato === "epub" ? lerEpub(dados) : lerPdf(dados));
    } catch (e) {
      throw e instanceof ErroDeArquivo ? e : new ErroDeArquivo("Esse arquivo parece danificado.");
    }
  } else if (formato === "txt") {
    lido = { paginas: Math.max(1, Math.round(arquivo.size / 1800)), estimada: true };
  }
  // Capa que não abre vira "sem capa", e a pessoa usa uma pronta.
  const capa = lido.capa ? await reduzirImagem(lido.capa, 800, 1200).catch(() => null) : null;
  return {
    titulo: lido.titulo || tituloDoNome(arquivo.name), autor: lido.autor || "", genero: lido.genero || "",
    paginas: lido.paginas ?? null, estimada: lido.estimada ?? false, capa,
  };
}

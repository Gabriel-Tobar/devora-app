import { abrirZip, caminhoNoZip, comoTexto, lerXml, nomeDoOpf, porNome } from "@/lib/livros/zip";

// EPUB é conteúdo não confiável. Em vez de mostrar o HTML do livro, montamos outro
// só com as marcações desta lista, sem nenhum atributo. Imagens só as de dentro do arquivo.
const ACEITAS = new Set(("p div section article h1 h2 h3 h4 h5 h6 em i strong b u s sub sup small br hr ul ol li blockquote " +
  "pre code table thead tbody tfoot tr td th caption figure figcaption dl dt dd ruby rt cite q span").split(" "));
const FORA = new Set("script style head iframe object embed audio video canvas form input button select textarea template link meta title noscript math".split(" "));
const EM_LINHA = new Set("em i strong b u s sub sup small span cite q ruby rt code a".split(" "));

export type Capitulo = { conteudo: DocumentFragment; imagens: HTMLImageElement[]; liberar: () => void };
export type LivroEpub = { pesos: number[]; carregar: (i: number) => Promise<Capitulo> };

function abrirPagina(dados: Uint8Array) {
  const fonte = comoTexto(dados);
  const doc = new DOMParser().parseFromString(fonte, "application/xhtml+xml");
  if (!doc.getElementsByTagName("parsererror").length) return doc;
  // XHTML com erro é comum: lê como HTML, que perdoa mais.
  return new DOMParser().parseFromString(fonte.replace(/<(title|script|style)\b[^>]*\/>/gi, ""), "text/html");
}

function limpar(origem: Node, destino: Node, imagem: (href: string, alt: string) => Node | null) {
  for (const no of origem.childNodes) {
    if (no.nodeType === Node.TEXT_NODE || no.nodeType === Node.CDATA_SECTION_NODE) {
      const texto = (no.nodeValue ?? "").replace(/[ \t\r\n\f]+/g, " ");
      if (texto) destino.appendChild(document.createTextNode(texto));
      continue;
    }
    if (no.nodeType !== Node.ELEMENT_NODE) continue;
    const nome = (no as Element).localName.toLowerCase();
    if (FORA.has(nome)) continue;
    if (nome === "img" || nome === "image") {
      const e = no as Element;
      const href = e.getAttribute("src") ?? e.getAttribute("href") ?? e.getAttributeNS("http://www.w3.org/1999/xlink", "href");
      const img = href && imagem(href, e.getAttribute("alt") ?? "");
      if (img) destino.appendChild(img);
      continue;
    }
    if (!ACEITAS.has(nome)) { limpar(no, destino, imagem); continue; } // some a marcação, fica o texto
    const novo = document.createElement(nome);
    limpar(no, novo, imagem);
    if (novo.childNodes.length || nome === "br" || nome === "hr" || nome === "td") destino.appendChild(novo);
  }
}

/** Espaço solto entre blocos não é texto do livro. */
function tirarEspacos(raiz: Node) {
  for (const no of [...raiz.childNodes]) {
    if (no.nodeType === Node.TEXT_NODE) {
      const linha = (v: Node | null) => v !== null && (v.nodeType === Node.TEXT_NODE || EM_LINHA.has((v as Element).localName));
      if (no.nodeValue === " " && !(linha(no.previousSibling) && linha(no.nextSibling))) no.remove();
    } else tirarEspacos(no);
  }
}

export async function abrirEpub(dados: Uint8Array): Promise<LivroEpub> {
  const tamanhos = new Map<string, number>();
  const inicio = await abrirZip(dados, (f) => {
    tamanhos.set(f.name, f.originalSize);
    return f.name === "META-INF/container.xml" || f.name.endsWith(".opf");
  });
  const opfNome = nomeDoOpf(inicio["META-INF/container.xml"]);
  if (!opfNome || !inicio[opfNome]) throw new Error("epub");
  const opf = lerXml(inicio[opfNome]);
  const itens = new Map(porNome(opf, "item").map((i) => [i.getAttribute("id"), i]));
  const capitulos = porNome(opf, "itemref").filter((r) => r.getAttribute("linear") !== "no").flatMap((r) => {
    const href = itens.get(r.getAttribute("idref"))?.getAttribute("href");
    const nome = href ? caminhoNoZip(opfNome, href) : "";
    return tamanhos.has(nome) ? [nome] : [];
  });
  if (!capitulos.length) throw new Error("epub");

  return {
    pesos: capitulos.map((c) => tamanhos.get(c)!),
    async carregar(i) {
      const nome = capitulos[i];
      const pagina = (await abrirZip(dados, (f) => f.name === nome))[nome];
      const conteudo = document.createDocumentFragment();
      if (!pagina) return { conteudo, imagens: [], liberar() {} };
      const pedidas = new Map<HTMLImageElement, string>();
      const doc = abrirPagina(pagina);
      limpar(doc.getElementsByTagNameNS("*", "body")[0] ?? doc.documentElement, conteudo, (href, alt) => {
        if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(href)) return null; // de fora do livro: não carrega
        let dentro: string;
        try { dentro = caminhoNoZip(nome, href); } catch { return null; }
        if (!tamanhos.has(dentro) || !/\.(jpe?g|png|gif|webp|svg)$/i.test(dentro)) return null;
        const img = document.createElement("img");
        img.alt = alt;
        img.draggable = false;
        pedidas.set(img, dentro);
        return img;
      });
      tirarEspacos(conteudo);
      const nomes = new Set(pedidas.values());
      const arquivos = nomes.size ? await abrirZip(dados, (f) => nomes.has(f.name)) : {};
      const urls: string[] = [];
      pedidas.forEach((dentro, img) => {
        const fim = dentro.split(".").pop()!.toLowerCase();
        const tipo = `image/${fim === "jpg" ? "jpeg" : fim === "svg" ? "svg+xml" : fim}`; // SVG dentro de <img> não roda script
        if (!arquivos[dentro]) return img.remove();
        urls.push(img.src = URL.createObjectURL(new Blob([arquivos[dentro]], { type: tipo })));
      });
      return { conteudo, imagens: [...pedidas.keys()], liberar: () => urls.forEach((u) => URL.revokeObjectURL(u)) };
    },
  };
}

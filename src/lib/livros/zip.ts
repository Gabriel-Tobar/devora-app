import { unzip, type UnzipFileInfo } from "fflate";

const LIMITE_INTERNO = 25 * 1024 * 1024; // contra zip que cresce demais ao abrir

export function abrirZip(dados: Uint8Array, quais: (f: UnzipFileInfo) => boolean) {
  return new Promise<Record<string, Uint8Array<ArrayBuffer>>>((ok, falha) =>
    unzip(dados, { filter: (f) => f.originalSize < LIMITE_INTERNO && quais(f) },
      (e, r) => (e ? falha(e) : ok(r as Record<string, Uint8Array<ArrayBuffer>>))));
}

/** Bytes para texto, respeitando a codificação declarada no arquivo. */
export function comoTexto(dados: Uint8Array) {
  const inicio = new TextDecoder("latin1").decode(dados.subarray(0, 200));
  const nome = dados[0] === 0xff && dados[1] === 0xfe ? "utf-16le" : dados[0] === 0xfe && dados[1] === 0xff ? "utf-16be"
    : /encoding=["']([\w-]+)["']/i.exec(inicio)?.[1] ?? "utf-8";
  try { return new TextDecoder(nome).decode(dados); } catch { return new TextDecoder().decode(dados); }
}

export const lerXml = (dados: Uint8Array) => new DOMParser().parseFromString(comoTexto(dados), "application/xml");
export const porNome = (raiz: Document | Element, nome: string) => [...raiz.getElementsByTagNameNS("*", nome)];

export function caminhoNoZip(base: string, href: string) {
  const partes = base.split("/").slice(0, -1);
  for (const p of decodeURIComponent(href.split(/[#?]/)[0]).split("/")) {
    if (p === "..") partes.pop();
    else if (p !== ".") partes.push(p);
  }
  return partes.join("/");
}

/** Endereço do arquivo principal (OPF) de um EPUB. */
export const nomeDoOpf = (container: Uint8Array | undefined) =>
  container && porNome(lerXml(container), "rootfile")[0]?.getAttribute("full-path");

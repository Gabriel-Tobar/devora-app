import { CATALOGO } from "./catalogo";
import { normalizar } from "./escolha";

/** Onde conseguir o livro por um caminho legal: de graça se é de domínio público, na loja se não é. */
export function ondeConseguir(titulo: string, autor: string) {
  const t = normalizar(titulo);
  const gutenberg = CATALOGO.find((c) => normalizar(c.titulo) === t)?.gutenberg;
  return gutenberg
    ? { gratis: true, url: `https://www.gutenberg.org/ebooks/${gutenberg}` }
    : { gratis: false, url: `https://play.google.com/store/search?${new URLSearchParams({ q: `${titulo} ${autor}`.trim(), c: "books", hl: "pt_BR", gl: "BR" })}` };
}

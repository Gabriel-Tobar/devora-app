// Regras puras da comunidade, usadas na tela e conferidas de novo no servidor.
export const TEXTO_MAXIMO = 500;
export const BIO_MAXIMA = 280;
export const TRECHO_MAXIMO = 600;
export const POR_PAGINA = 20;

export const nomePublico = (nome: string) => nome.trim() || "Leitor da Devora";

/** Grifo longo entra cortado, sem quebrar a última palavra. */
export function cortarTrecho(texto: string) {
  const t = texto.trim();
  return t.length <= TRECHO_MAXIMO ? t : `${t.slice(0, TRECHO_MAXIMO - 1).replace(/\s+\S*$/, "")}…`;
}

export function problemaNoPost(texto: string, temOutroConteudo: boolean) {
  if (!texto.trim() && !temOutroConteudo) return "Escreva algo antes de publicar.";
  if (texto.trim().length > TEXTO_MAXIMO) return `Use até ${TEXTO_MAXIMO} caracteres.`;
  return null;
}

export const ASSUNTO_MAXIMO = 120;
export const LINK_MAXIMO = 500;

/** Sem acento e em minúsculas, igual a private.simples no banco. */
export const simples = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Aceita "site.com/x" e devolve o endereço completo. Só http e https; o resto vira null. */
export function lerLink(valor: string) {
  const v = valor.trim();
  if (!v || /\s/.test(v)) return null;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(v) && !/^[^/]+\.[^/]+:\d/.test(v) ? v : `https://${v}`);
    if ((u.protocol !== "https:" && u.protocol !== "http:") || u.username || u.password || !/\.[a-z0-9-]{2,}$/i.test(u.hostname)) return null;
    return u.href.length <= LINK_MAXIMO ? u.href : null;
  } catch { return null; }
}

/** "https://www.site.com/pagina/" vira "site.com/pagina". */
export const linkCurto = (link: string) => link.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

export type Pedaco = { tipo: "texto" | "link" | "pessoa"; valor: string; destino?: string };
// Sem lookbehind: iPhones com iOS antigo não abrem o arquivo que usa isso.
const ACHADOS = /(https?:\/\/[^\s<>"]+)|@([a-z0-9]{2,24})(?![\p{L}\p{N}_])/giu;
const GRUDADO = /[\p{L}\p{N}_@.]/u;
const achar = (texto: string) => [...texto.matchAll(ACHADOS)].filter((m) => m[1] || !GRUDADO.test(texto.charAt(m.index - 1)));

/** Separa o texto em pedaços: endereços e @ de quem existe (`pessoas`: @ para id) viram link. */
export function separar(texto: string, pessoas: Record<string, string> = {}): Pedaco[] {
  const partes: Pedaco[] = [];
  let fim = 0;
  for (const m of achar(texto)) {
    let valor = m[0], destino: string | null | undefined;
    if (m[1]) { valor = valor.replace(/[.,;:!?)\]]+$/, ""); destino = lerLink(valor); }
    else destino = pessoas[m[2].toLowerCase()];
    if (!destino) continue;
    if (m.index > fim) partes.push({ tipo: "texto", valor: texto.slice(fim, m.index) });
    partes.push({ tipo: m[1] ? "link" : "pessoa", valor, destino });
    fim = m.index + valor.length;
  }
  if (fim < texto.length) partes.push({ tipo: "texto", valor: texto.slice(fim) });
  return partes;
}
export const arrobasEm = (texto: string) => achar(texto).flatMap((m) => (m[2] ? m[2].toLowerCase() : []));

/** O pedaço "@nom" que está sendo escrito logo antes do cursor, ou null. */
export function marcando(texto: string, cursor: number) {
  const m = /(^|[^\p{L}\p{N}_@.])@([\p{L}\p{N}]{0,24})$/u.exec(texto.slice(0, cursor));
  return m ? { de: cursor - m[2].length - 1, busca: simples(m[2]) } : null;
}

const dia = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", timeZone: "America/Sao_Paulo" });
const diaComAno = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric", timeZone: "America/Sao_Paulo" });
const mesAno = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "America/Sao_Paulo" });

export function haQuanto(data: string, agora = Date.now()) {
  const d = new Date(data), min = Math.floor((agora - d.getTime()) / 60_000);
  if (min < 1) return "agora";
  if (min < 60) return `${min} min`;
  if (min < 24 * 60) return `${Math.floor(min / 60)} h`;
  if (min < 7 * 24 * 60) return `${Math.floor(min / 1440)} d`;
  return (min < 300 * 1440 ? dia : diaComAno).format(d).replaceAll(".", "");
}
export const desdeQuando = (data: string) => mesAno.format(new Date(data));
export const plural = (n: number, um: string, varios: string) => `${n.toLocaleString("pt-BR")} ${n === 1 ? um : varios}`;

/** Escolhas do campo Livro que não são um livro da estante. */
export const ESTANTE_TODA = "Toda a minha estante";
export type EscolhaDeLivro = "" | "estante" | "outro" | "manter" | (string & {});

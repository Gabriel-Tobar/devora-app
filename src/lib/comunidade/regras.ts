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

export function problemaNoPost(texto: string, temTrecho: boolean) {
  if (!texto.trim() && !temTrecho) return "Escreva algo antes de publicar.";
  if (texto.trim().length > TEXTO_MAXIMO) return `Use até ${TEXTO_MAXIMO} caracteres.`;
  return null;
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

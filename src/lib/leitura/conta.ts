// Contas puras do leitor.

/** Posição em EPUB: "capítulo:letra". Em PDF: só a página, começando em 1. */
export function lerPosicao(v: string | null): [number, number] {
  const m = /^(\d{1,9})(?::(\d{1,9}))?$/.exec(v ?? "");
  return m ? [Number(m[1]), Number(m[2] ?? 0)] : [0, 0];
}
export const posicaoValida = (v: string) => /^\d{1,9}(:\d{1,9})?$/.test(v);

export type Trecho = { capitulo: number; ini: number; fim: number };
export function lerTrecho(v: string): Trecho | null {
  const m = /^(\d{1,9}):(\d{1,9})-(\d{1,9})$/.exec(v);
  if (!m) return null;
  const [capitulo, ini, fim] = m.slice(1).map(Number);
  return fim > ini ? { capitulo, ini, fim } : null;
}
export const escreverTrecho = (t: Trecho) => `${t.capitulo}:${t.ini}-${t.fim}`;

/** Quanto do livro já passou, de 0 a 1. Cada capítulo pesa pelo tamanho. */
export function progressoDoLivro(pesos: number[], capitulo: number, parte: number) {
  const total = pesos.reduce((a, b) => a + b, 0);
  if (!total) return 0;
  const antes = pesos.slice(0, capitulo).reduce((a, b) => a + b, 0);
  return Math.min(1, (antes + (pesos[capitulo] ?? 0) * Math.min(1, Math.max(0, parte))) / total);
}

export const paginaDoProgresso = (progresso: number, paginas: number) =>
  Math.min(paginas, Math.floor(progresso * paginas + 1e-9) + 1);

/** "5 h" ou "40 min", em um ritmo comum de cerca de 1,3 minuto por página. */
export function tempoDeLeitura(paginas: number) {
  const min = Math.max(1, Math.round(paginas * 1.3));
  return min < 60 ? `${min} min` : `${Math.round(min / 60)} h`;
}

/** Frase em volta de uma letra do texto. Quebra de linha no meio não encerra a frase. */
export function fraseEm(texto: string, i: number): [number, number] {
  for (const f of new Intl.Segmenter("pt-BR", { granularity: "sentence" }).segment(texto.replace(/\s/g, " "))) {
    const fim = f.index + f.segment.length;
    if (i < fim) return [f.index + (f.segment.length - f.segment.trimStart().length), f.index + f.segment.trimEnd().length];
  }
  return [0, texto.length];
}

/** Move uma ponta da seleção uma palavra para frente (1) ou para trás (-1). */
export function moverPalavra(palavras: [number, number][], posicao: number, ponta: "ini" | "fim", sentido: 1 | -1) {
  const pontos = palavras.map((p) => p[ponta === "ini" ? 0 : 1]);
  return (sentido === 1 ? pontos.find((x) => x > posicao) : pontos.findLast((x) => x < posicao)) ?? posicao;
}

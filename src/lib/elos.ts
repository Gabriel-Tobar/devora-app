// Mordômetro: o XP de cada livro devorado e os elos. Os pontos são contados no banco (tabela devoracoes).
export const XP_POR_LIVRO = 100;

/** `cor` pinta a medalha; `fundo` fica atrás do nome, sempre com letra escura. */
export const ELOS = [
  { nome: "Bronze", de: 0, cor: "#b8703a", fundo: "#f3e3d6" },
  { nome: "Prata", de: 100, cor: "#8591a0", fundo: "#e6eaef" },
  { nome: "Ouro", de: 300, cor: "#dd9b00", fundo: "#fbecc4" },
  { nome: "Platina", de: 600, cor: "#2f9c94", fundo: "#d5f0ec" },
  { nome: "Diamante", de: 1000, cor: "#3b82f6", fundo: "#dce8fe" },
  { nome: "Devorador", de: 1500, cor: "#ff5a1f", fundo: "#ffd9c7" },
] as const;
export type Elo = (typeof ELOS)[number];

/** Onde a pessoa está: elo, quanto já andou dentro dele e o que falta para o próximo. */
export function lerElo(xp: number) {
  const total = Math.max(0, Math.floor(xp) || 0);
  const indice = ELOS.findLastIndex((e) => total >= e.de);
  const elo = ELOS[indice], proximo: Elo | undefined = ELOS[indice + 1];
  const dentro = total - elo.de, meta = proximo ? proximo.de - elo.de : 0;
  const falta = proximo ? proximo.de - total : 0;
  return { total, indice, elo, proximo, dentro, meta, falta, livros: Math.ceil(falta / XP_POR_LIVRO), porcento: proximo ? (dentro / meta) * 100 : 100 };
}

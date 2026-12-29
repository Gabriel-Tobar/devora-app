// Mordômetro: quanto vale cada coisa e os elos. Quem conta é o banco (tabela ganhos, só por gatilho).
export const XP = { livro: 50, releitura: 50, dia: 25, post: 5 } as const;
export type TipoDeGanho = keyof typeof XP;
/** Limites que o banco aplica. Ficam aqui para a tela explicar. */
export const POSTS_POR_DIA = 5, DIAS_PARA_RELER = 7;
export type Ganho = { id: string; tipo: TipoDeGanho };
export const MOTIVOS: Record<TipoDeGanho, string> = { livro: "Livro devorado", releitura: "Livro relido", dia: "Primeira visita do dia", post: "Publicação na comunidade" };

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

export const pontos = (n: number) => n.toLocaleString("pt-BR");
export const emLivros = (xp: number) => { const n = Math.ceil(xp / XP.livro); return n === 1 ? "1 livro" : `${n} livros`; };

/** Onde a pessoa está: elo, quanto já andou dentro dele e o que falta para o próximo. */
export function lerElo(xp: number) {
  const total = Math.max(0, Math.floor(xp) || 0);
  const indice = ELOS.findLastIndex((e) => total >= e.de);
  const elo = ELOS[indice], proximo: Elo | undefined = ELOS[indice + 1];
  const dentro = total - elo.de, meta = proximo ? proximo.de - elo.de : 0;
  return { total, indice, elo, proximo, dentro, meta, falta: proximo ? proximo.de - total : 0, porcento: proximo ? (dentro / meta) * 100 : 100 };
}

/** Lugar de cada um em uma lista já em ordem de XP. Quem empata divide o lugar. */
export const lugares = (xps: number[]) => xps.map((xp) => xps.indexOf(xp) + 1);

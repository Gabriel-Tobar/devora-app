import { TRACOS, type NomeIcone } from "@/componentes/Icones";
import type { Evento } from "@/lib/supabase/tipos";

// Selos por ações e por eventos. Quem entrega é o banco (private.medir_selos): aqui ficam só o nome e o desenho.
// Os ids casam com os do banco. O selo de quem fundou a Devora não entra nesta lista de propósito.
export const TONS = {
  livro: { fundo: "#ff5a1f", cor: "#fff" },
  habito: { fundo: "#c43a06", cor: "#fff" },
  pessoas: { fundo: "#ffd9c7", cor: "#141414" },
  evento: { fundo: "#141414", cor: "#ffd9c7" },
} as const;

export type Selo = { id: string; nome: string; como: string; icone: NomeIcone; tom: keyof typeof TONS };
/** `ganhoEm`: dia por extenso, quando a pessoa já tem. `feito` e `meta`: quanto falta, só para quem está vendo os próprios. */
export type SeloNaTela = Selo & { ganhoEm?: string; quando?: string; feito?: number; meta?: number };

export const SELOS: Selo[] = [
  { id: "mesa-posta", nome: "Mesa Posta", como: "Complete os primeiros passos.", icone: "mesa", tom: "habito" },
  { id: "primeira-mordida", nome: "Primeira Mordida", como: "Devore um livro até o fim.", icone: "mordida", tom: "livro" },
  { id: "boca-cheia", nome: "Boca Cheia", como: "Devore 5 livros.", icone: "pilha", tom: "livro" },
  { id: "cardapio-variado", nome: "Cardápio Variado", como: "Devore livros de 3 gêneros diferentes.", icone: "talheres", tom: "livro" },
  { id: "bis", nome: "Bis", como: "Releia um livro com o botão “Ler de novo”.", icone: "atualizar", tom: "livro" },
  { id: "fome-de-todo-dia", nome: "Fome de Todo Dia", como: "Abra a Devora 7 dias seguidos.", icone: "chama", tom: "habito" },
  { id: "coruja", nome: "Coruja", como: "Vire uma página entre a meia-noite e as 5 da manhã.", icone: "coruja", tom: "habito" },
  { id: "caneta-solta", nome: "Caneta Solta", como: "Faça 25 grifos.", icone: "lapis", tom: "habito" },
  { id: "lingua-solta", nome: "Língua Solta", como: "Publique 10 vezes na comunidade. Contam até 5 por dia.", icone: "comentar", tom: "pessoas" },
  { id: "caiu-no-gosto", nome: "Caiu no Gosto", como: "Receba 5 curtidas em uma publicação.", icone: "curtir", tom: "pessoas" },
];

const diaDoMes = (d: string) => new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`));

/** Datas no formato 2026-12-31, comparadas como texto. O último dia ainda vale. */
export const faseDoEvento = (e: Pick<Evento, "de" | "ate">, hoje: string) => (hoje < e.de ? "depois" : hoje > e.ate ? "passou" : "agora");

export function quandoE(e: Pick<Evento, "de" | "ate">, hoje: string) {
  const fase = faseDoEvento(e, hoje);
  if (e.de === e.ate) return fase === "agora" ? "É hoje" : fase === "depois" ? `Só em ${diaDoMes(e.de)}` : `Foi em ${diaDoMes(e.de)}`;
  return fase === "agora" ? `Vai até ${diaDoMes(e.ate)}` : fase === "depois" ? `De ${diaDoMes(e.de)} a ${diaDoMes(e.ate)}` : `Foi até ${diaDoMes(e.ate)}`;
}

export const seloDoEvento = (e: Evento, hoje: string): SeloNaTela =>
  ({ id: e.id, nome: e.nome, como: e.como, icone: e.icone in TRACOS ? (e.icone as NomeIcone) : "estrela", tom: "evento", quando: quandoE(e, hoje) });

/** Evento para mostrar em Hoje: o que está valendo ou começa em até três dias, se a pessoa ainda não ganhou o selo. */
export function eventoDaVez(eventos: Evento[], hoje: string, tenho: string[]) {
  const limite = new Date(Date.parse(`${hoje}T12:00:00Z`) + 3 * 86_400_000).toISOString().slice(0, 10);
  return eventos.filter((e) => e.ate >= hoje && e.de <= limite && !tenho.includes(e.id)).sort((a, b) => a.de.localeCompare(b.de))[0];
}

import type { Livro } from "@/lib/supabase/tipos";
import type { Indicacao } from "./catalogo";

type DaEstante = Pick<Livro, "titulo" | "genero" | "nota" | "status">;
type Resposta = { titulo: string; resposta: string | null };

export const normalizar = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Mesmo título, com ou sem subtítulo. */
const mesmo = (a: string, b: string) => a === b || a.startsWith(`${b} `) || b.startsWith(`${a} `);

/** Número fixo entre 0 e 1 para um texto. Troca a cada dia, mas não a cada visita. */
export function sorte(texto: string) {
  let h = 2166136261;
  for (const c of texto) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 2 ** 32;
}

export const hojeEmSaoPaulo = (agora = new Date()) => new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(agora);

// Do que a pessoa escreveu no gênero para os gêneros do catálogo. O que casa sai do texto, para "ficção científica" não virar "ficção".
const NICHOS: [RegExp, string[]][] = [
  [/ficcao cientifica|science fiction|sci fi|distopia|dystopi\w*|cyberpunk/g, ["Ficção científica"]],
  [/nao ficcao|non ?fiction|ciencias?\b|\bsciences?|filosofia|philosophy|psicologia|psychology|educacao|education|politica|politics|sociologia|ensaios?\b|essays?/g, ["Não ficção"]],
  [/auto ?ajuda|self help|desenvolvimento pessoal|habitos|produtividade|motivaca?o\w*/g, ["Autoajuda"]],
  [/negocios?|business|financ\w*|economia|economics|empreendedorismo|investimentos?|dinheiro/g, ["Negócios"]],
  [/infanto ?juvenil|infantil|juvenil|juvenile|young adult|children\w*|\bya\b/g, ["Infantojuvenil"]],
  [/autobiogra\w*|biogra\w*|memorias?|memoirs?|diarios?/g, ["Biografia", "Memórias"]],
  [/quadrinhos?|\bhqs?\b|mangas?\b|comics?|graphic novels?/g, ["Quadrinhos"]],
  [/fantas\w*|magia|magic/g, ["Fantasia"]],
  [/terror|horror/g, ["Terror"]],
  [/suspense|thrillers?/g, ["Suspense", "Policial"]],
  [/polici\w*|crimes?|detetives?|detective|misterios?|mystery|mysteries|noir/g, ["Policial", "Suspense"]],
  [/aventuras?|adventures?|acao/g, ["Aventura"]],
  [/contos?\b|cronicas?|short stories/g, ["Contos"]],
  [/poe\w*/g, ["Poesia"]],
  [/teatro|dramaturgia|dramas?\b|plays?\b/g, ["Teatro"]],
  [/relig\w*|espirit\w*|crist\w*|christian\w*|biblia/g, ["Religião"]],
  [/roman\w*|love/g, ["Romance"]],
  [/historia|history|historico|historical/g, ["História"]],
  [/fabulas?/g, ["Fábula", "Contos"]],
  [/ficcao|fiction|literatura|literature|classicos?|classics?|novelas?/g, ["Romance", "Novela", "Contos", "Fábula"]],
];

export function nichosDe(genero: string) {
  let resto = normalizar(genero);
  const achados = new Set<string>();
  for (const [padrao, generos] of NICHOS) {
    const depois = resto.replace(padrao, " ");
    if (depois !== resto) generos.forEach((g) => achados.add(g));
    resto = depois;
  }
  return [...achados];
}

export type Escolha = {
  /** Vazio quando a estante ainda não diz do que a pessoa gosta. */
  nichos: string[];
  /** Nulo só quando o catálogo inteiro já teve resposta. */
  mordida: { indicacao: Indicacao; motivo: string } | null;
};

/** Primeiro os gêneros da estante, sem repetir o que já está nela ou já teve resposta. Quando eles acabam, ou com a estante vazia, vale o catálogo todo. */
export function escolherIndicacao(catalogo: Indicacao[], livros: DaEstante[], respostas: Resposta[], semente: string): Escolha {
  const fora = [...livros, ...respostas].map((l) => normalizar(l.titulo));
  const gosto = new Map<string, number>();
  for (const l of livros) {
    const peso = l.status === "larguei" || (l.nota ?? 3) < 3 ? -1 : (l.nota ?? 3) >= 4 ? 2 : 1;
    for (const g of nichosDe(l.genero)) gosto.set(g, (gosto.get(g) ?? 0) + peso);
  }
  const nichos = [...gosto].filter(([, p]) => p > 0).sort((a, b) => b[1] - a[1]).map(([g]) => g);
  // "Não curti" pede outra dica no mesmo assunto.
  const ultima = respostas[0]?.resposta === "nao_curti" ? catalogo.find((c) => c.titulo === respostas[0].titulo)?.genero : undefined;
  const novos = catalogo.filter((c) => { const t = normalizar(c.titulo); return !fora.some((f) => mesmo(f, t)); });
  const doGosto = novos.filter((c) => nichos.includes(c.genero));
  const semAversao = novos.filter((c) => (gosto.get(c.genero) ?? 0) >= 0);
  let mordida: Escolha["mordida"] = null, maior = -Infinity;
  for (const c of [doGosto, semAversao, novos].find((l) => l.length) ?? []) {
    const pontos = Math.min(3, gosto.get(c.genero) ?? 0) / 6 + (c.genero === ultima ? 5 : 0) + ((c.nota ?? 4.1) - 4) / 2 + sorte(`${semente}|${c.titulo}`);
    if (pontos <= maior) continue;
    maior = pontos;
    mordida = { indicacao: c, motivo: doGosto.length ? `Porque você tem ${c.genero.toLowerCase()} na estante` : nichos.length ? "Um favorito dos leitores, fora dos seus gêneros" : "Escolha da Devora para hoje" };
  }
  return { nichos, mordida };
}

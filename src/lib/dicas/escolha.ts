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

/** Fora o que já está na estante e o que já teve resposta. Puxa para os gêneros de que a pessoa gosta. */
export function escolherIndicacao(catalogo: Indicacao[], livros: DaEstante[], respostas: Resposta[], semente: string) {
  const fora = [...livros, ...respostas].map((l) => normalizar(l.titulo));
  const gosto = new Map<string, number>();
  for (const l of livros) {
    const g = normalizar(l.genero);
    const peso = l.status === "larguei" || (l.nota ?? 3) < 3 ? -1 : (l.nota ?? 3) >= 4 ? 2 : 1;
    if (g) gosto.set(g, (gosto.get(g) ?? 0) + peso);
  }
  // "Não curti" pede outra dica no mesmo assunto.
  const ultima = respostas[0]?.resposta === "nao_curti" ? catalogo.find((c) => c.titulo === respostas[0].titulo)?.genero : undefined;
  let melhor: { indicacao: Indicacao; motivo: string } | null = null, maior = -Infinity;
  for (const c of catalogo) {
    const t = normalizar(c.titulo);
    if (fora.some((f) => mesmo(f, t))) continue;
    const afinidade = Math.max(-1, Math.min(2, gosto.get(normalizar(c.genero)) ?? 0)) / 2;
    const pontos = afinidade + (c.genero === ultima ? 5 : 0) + sorte(`${semente}|${c.titulo}`);
    if (pontos <= maior) continue;
    maior = pontos;
    melhor = { indicacao: c, motivo: afinidade > 0 ? `Porque ${normalizar(c.genero) === "nao ficcao" ? "não ficção" : c.genero.toLowerCase()} combina com a sua estante` : "Escolha da Devora para hoje" };
  }
  return melhor;
}

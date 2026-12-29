import type { Livro, StatusLivro } from "@/lib/supabase/tipos";

// Regras puras dos livros, usadas na tela e conferidas de novo no servidor.

export const FORMATOS = ["epub", "pdf", "mobi", "azw3", "fb2", "cbz", "txt"] as const;
export type Formato = (typeof FORMATOS)[number];
/** Formatos que o leitor já abre. Os outros chegam na etapa 5. */
export const abreNoLeitor = (f: string | null): f is "epub" | "pdf" => f === "epub" || f === "pdf";
export const TAMANHO_MAXIMO = 50 * 1024 * 1024;

export const STATUS: Record<StatusLivro, string> = {
  fila: "Na fila", devorando: "Devorando", devorado: "Devorado", larguei: "Larguei",
};

export type CamposLivro = {
  titulo: string; autor: string; genero: string; paginas: number | null;
  status: StatusLivro; folder_id: string | null; etiquetas: string[];
  capa_modelo: string | null; capa_path: string | null;
};

const lista = new Intl.ListFormat("pt-BR", { type: "unit", style: "narrow" });

/** O que falta para salvar. Livro sem arquivo (criado por dica) pode não ter páginas. */
export function oQueFalta(l: Pick<CamposLivro, "titulo" | "autor" | "genero" | "paginas" | "capa_modelo" | "capa_path">, temArquivo: boolean) {
  const falta: string[] = [];
  if (!l.capa_modelo && !l.capa_path) falta.push("capa");
  if (!l.titulo.trim()) falta.push("título");
  if (!l.autor.trim()) falta.push("autor");
  if (!l.genero.trim()) falta.push("gênero");
  const paginasOk = Number.isInteger(l.paginas) && l.paginas! > 0;
  if (!paginasOk && (temArquivo || l.paginas !== null)) falta.push("número de páginas");
  return falta;
}

export const textoFalta = (falta: string[]) =>
  falta.length ? `Falta: ${lista.formatToParts(falta).map((p) => (p.type === "element" ? p.value : ", ")).join("")}.` : "";

export function formatoDoArquivo(nome: string): Formato | null {
  const fim = nome.toLowerCase().split(".").pop() ?? "";
  return FORMATOS.find((f) => f === fim) ?? null;
}

/** Confere extensão, tamanho e os primeiros bytes. Devolve o problema, ou null. */
export function problemaDoArquivo(nome: string, tamanho: number, inicio: Uint8Array): string | null {
  const formato = formatoDoArquivo(nome);
  if (!formato) return "Esse formato não abre aqui. Use EPUB, PDF, MOBI, AZW3, FB2, CBZ ou TXT.";
  if (tamanho === 0) return "Esse arquivo está vazio.";
  if (tamanho > TAMANHO_MAXIMO) return "Esse arquivo passa de 50 MB, o limite por livro.";
  const texto = String.fromCharCode(...inicio);
  const zip = texto.startsWith("PK");
  if ((formato === "epub" || formato === "cbz") && !zip) return "Esse arquivo parece danificado.";
  if (formato === "pdf" && !texto.includes("%PDF")) return "Esse PDF parece danificado.";
  return null;
}

export const tituloDoNome = (nome: string) =>
  nome.replace(/\.[^.]+$/, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();

/** Etiquetas que já vêm prontas. As que a pessoa cria passam a aparecer junto. */
export const ETIQUETAS_PRONTAS = ["Devorar", "Devorados", "Favorito", "Reler", "Emprestado"];
const chave = (e: string) => e.trim().toLocaleLowerCase("pt-BR");

/** Junta listas sem repetir, ignorando maiúsculas e espaços. */
export function juntarEtiquetas(...listas: string[][]) {
  const vistas = new Map<string, string>();
  for (const e of listas.flat()) if (e.trim() && !vistas.has(chave(e))) vistas.set(chave(e), e.trim().slice(0, 40));
  return [...vistas.values()];
}

export const FIXAS = {
  todos: { nome: "Todos os livros", vazia: "Tudo o que você adicionar" },
  "quero-ler": { nome: "Quero ler", vazia: "Livros ainda sem arquivo" },
} as const;
export type IdFixa = keyof typeof FIXAS;
export type PastaFixa = { id: IdFixa; nome: string; vazia: string; oculta: boolean };
export const ehFixa = (id: string): id is IdFixa => Object.hasOwn(FIXAS, id);

/** Aceita qualquer coisa vinda do banco e devolve as duas pastas fixas. */
export function lerFixas(valor: unknown): Record<IdFixa, PastaFixa> {
  const v = (valor && typeof valor === "object" ? valor : {}) as Record<string, { nome?: unknown; oculta?: unknown } | undefined>;
  const ler = (id: IdFixa): PastaFixa => {
    const nome = v[id]?.nome;
    return { ...FIXAS[id], id, nome: (typeof nome === "string" && nome.trim().slice(0, 80)) || FIXAS[id].nome, oculta: v[id]?.oculta === true };
  };
  return { todos: ler("todos"), "quero-ler": ler("quero-ler") };
}

/** Datas e progresso que mudam junto com o status. */
export function aoMudarStatus(
  antes: Pick<Livro, "status" | "iniciado_em" | "progresso" | "pagina_atual">, depois: StatusLivro, paginas: number | null, agora: string) {
  if (antes.status === depois) return {};
  if (depois === "devorado")
    return { iniciado_em: antes.iniciado_em ?? agora, concluido_em: agora, progresso: 100, pagina_atual: paginas ?? antes.pagina_atual, relendo: false };
  // Saiu de Devorado: recomeça do zero.
  const volta = antes.status === "devorado" ? { concluido_em: null, progresso: 0, pagina_atual: 0, posicao: null } : {};
  if (depois === "devorando") return { ...volta, iniciado_em: antes.status === "devorado" ? agora : antes.iniciado_em ?? agora };
  return volta;
}

export function rotuloDoLivro(l: Pick<Livro, "status" | "progresso">) {
  return l.status === "devorando" ? `${Math.round(l.progresso)}% lido` : STATUS[l.status];
}

export const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
export const ehUuid = (v: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);

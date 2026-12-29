// Espelha supabase/migrations. Ao mudar o banco, atualize aqui também.
export type Json = string | number | boolean | null | { [chave: string]: Json | undefined } | Json[];

export type StatusLivro = "fila" | "devorando" | "devorado" | "larguei";
export type RespostaDica = "quero" | "ja_li" | "nao_curti";

type Base = { id: string; user_id: string; created_at: string };

type Perfil = {
  id: string; created_at: string; nome: string; foto_path: string | null; preferencias_leitor: NonNullable<Json>;
  pastas_fixas: NonNullable<Json>; verificado_em: string | null;
};
export type Pasta = Base & { nome: string };
export type Livro = Base & {
  folder_id: string | null; titulo: string; autor: string; genero: string; paginas: number | null;
  status: StatusLivro; pagina_atual: number; posicao: string | null; progresso: number; nota: number | null;
  etiquetas: string[]; capa_path: string | null; capa_modelo: string | null; arquivo_path: string | null;
  formato: string | null; iniciado_em: string | null; concluido_em: string | null;
};
type Grifo = Base & { book_id: string; texto: string; cor: string; posicao: string; pagina: number | null };
type Anotacao = Base & { book_id: string; highlight_id: string | null; texto: string; pagina: number | null };
type Dica = Base & {
  titulo: string; autor: string; motivo: string; capa_url: string | null; google_books_id: string | null;
  resposta: RespostaDica | null; respondida_em: string | null;
};
type InscricaoPush = Base & { endpoint: string; chaves: NonNullable<Json> };

type Tabela<Linha, Obrigatorios extends keyof Linha> = {
  Row: Linha;
  Insert: Pick<Linha, Obrigatorios> & Partial<Linha>;
  Update: Partial<Linha>;
  Relationships: [];
};

export type Database = {
  __InternalSupabase: { PostgrestVersion: "17.2" };
  public: {
    Tables: {
      profiles: Tabela<Perfil, "id">;
      folders: Tabela<Pasta, "nome">;
      books: Tabela<Livro, "titulo" | "autor">;
      highlights: Tabela<Grifo, "book_id" | "texto" | "cor" | "posicao">;
      notes: Tabela<Anotacao, "book_id" | "texto">;
      recommendations: Tabela<Dica, "titulo" | "autor" | "motivo">;
      push_subscriptions: Tabela<InscricaoPush, "endpoint" | "chaves">;
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: { status_livro: StatusLivro; resposta_dica: RespostaDica };
    CompositeTypes: Record<never, never>;
  };
};

import "server-only";
import { cache } from "react";
import { comoModelo } from "@/componentes/Capa";
import { exigirConta } from "@/lib/supabase/servidor";
import type { Livro } from "@/lib/supabase/tipos";

const VALIDADE = 60 * 60; // URLs assinadas valem uma hora

export type LivroNaTela = Livro & { capaUrl: string | null };

export async function comCapas(livros: Livro[]): Promise<LivroNaTela[]> {
  const caminhos = livros.flatMap((l) => l.capa_path ?? []);
  const urls = new Map<string, string>();
  if (caminhos.length) {
    const { supabase } = await exigirConta();
    const { data } = await supabase.storage.from("capas").createSignedUrls(caminhos, VALIDADE);
    data?.forEach((u) => { if (u.path && u.signedUrl) urls.set(u.path, u.signedUrl); });
  }
  return livros.map((l) => ({ ...l, capaUrl: (l.capa_path && urls.get(l.capa_path)) || null }));
}

export const propsCapa = (l: LivroNaTela) =>
  ({ titulo: l.titulo, autor: l.autor, modelo: comoModelo(l.capa_modelo), imagem: l.capaUrl });

export const listarLivros = cache(async () => {
  const { supabase } = await exigirConta();
  const { data, error } = await supabase.from("books").select("*").order("created_at", { ascending: false });
  if (error) throw new Error("Não foi possível carregar os livros.");
  return comCapas(data);
});

export const listarPastas = cache(async () => {
  const { supabase } = await exigirConta();
  const { data, error } = await supabase.from("folders").select("*").order("created_at");
  if (error) throw new Error("Não foi possível carregar as pastas.");
  return data;
});

export async function buscarLivro(id: string) {
  const { supabase } = await exigirConta();
  const { data, error } = await supabase.from("books").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error("Não foi possível carregar o livro.");
  return data ? (await comCapas([data]))[0] : null;
}

export const buscarPerfil = cache(async () => {
  const { supabase, id, email } = await exigirConta();
  const { data, error } = await supabase.from("profiles").select("nome, foto_path, preferencias_leitor").eq("id", id).single();
  if (error) throw new Error("Não foi possível carregar o perfil.");
  const foto = data.foto_path
    ? (await supabase.storage.from("fotos").createSignedUrl(data.foto_path, VALIDADE)).data?.signedUrl ?? null : null;
  return { id, email, nome: data.nome, foto, preferencias: data.preferencias_leitor };
});

import "server-only";
import { cache } from "react";
import { comoModelo, type ModeloCapa } from "@/componentes/Capa";
import { assinar } from "@/lib/livros/dados";
import { exigirConta } from "@/lib/supabase/servidor";
import type { Membro, PostDoFeed } from "@/lib/supabase/tipos";
import { haQuanto, nomePublico, POR_PAGINA } from "./regras";

export type Pessoa = { id: string; nome: string; bio: string; foto: string | null; verificado: boolean; desde: string; eu: boolean };
export type PostNaTela = {
  id: string; respostaA: string | null; texto: string; trecho: string | null; data: string; quando: string; meu: boolean;
  livro: { titulo: string; autor: string; modelo: ModeloCapa; imagem: string | null } | null;
  autor: { id: string; nome: string; foto: string | null; verificado: boolean };
  curtidas: number; respostas: number; curti: boolean;
};
type Filtro = { p_autor?: string; p_post?: string; p_respostas_de?: string; p_antes?: string; p_limite?: number };

async function comImagens(linhas: PostDoFeed[], eu: string): Promise<PostNaTela[]> {
  const [fotos, capas] = await Promise.all([
    assinar("fotos", linhas.flatMap((p) => p.foto_path ?? [])), assinar("capas", linhas.flatMap((p) => p.livro_capa_path ?? []))]);
  return linhas.map((p) => ({
    id: p.id, respostaA: p.resposta_a, texto: p.texto, trecho: p.trecho, data: p.created_at, quando: haQuanto(p.created_at), meu: p.user_id === eu,
    livro: p.livro_titulo ? {
      titulo: p.livro_titulo, autor: p.livro_autor ?? "", modelo: comoModelo(p.livro_capa_modelo),
      imagem: (p.livro_capa_path && capas.get(p.livro_capa_path)) || null,
    } : null,
    autor: { id: p.user_id, nome: nomePublico(p.nome), foto: (p.foto_path && fotos.get(p.foto_path)) || null, verificado: p.verificado },
    curtidas: Number(p.curtidas), respostas: Number(p.respostas), curti: p.curti,
  }));
}

export async function lerFeed(filtro: Filtro = {}) {
  const { supabase, id } = await exigirConta();
  // Um a mais só para saber se ainda há o que mostrar.
  const limite = filtro.p_limite ?? POR_PAGINA;
  const { data, error } = await supabase.rpc("feed", { ...filtro, p_limite: limite + 1 });
  if (error) throw new Error("Não foi possível carregar a comunidade.");
  return { posts: await comImagens(data.slice(0, limite), id), temMais: data.length > limite };
}

async function naTela(membros: Membro[], eu: string): Promise<Pessoa[]> {
  const fotos = await assinar("fotos", membros.flatMap((m) => m.foto_path ?? []));
  return membros.map((m) => ({
    id: m.id, nome: nomePublico(m.nome), bio: m.bio, foto: (m.foto_path && fotos.get(m.foto_path)) || null,
    verificado: m.verificado, desde: m.created_at, eu: m.id === eu,
  }));
}

/** Todo mundo da comunidade, do mais novo para o mais antigo. */
export const listarPessoas = cache(async (limite = 500) => {
  const { supabase, id } = await exigirConta();
  const { data, error, count } = await supabase.from("membros").select("*", { count: "exact" }).order("created_at", { ascending: false }).limit(limite);
  if (error) throw new Error("Não foi possível carregar os perfis.");
  return { pessoas: await naTela(data, id), total: count ?? data.length };
});

export async function buscarPessoa(quem: string) {
  const { supabase, id } = await exigirConta();
  const [{ data, error }, posts] = await Promise.all([
    supabase.from("membros").select("*").eq("id", quem).maybeSingle(),
    supabase.from("posts").select("id", { count: "exact", head: true }).eq("user_id", quem).is("resposta_a", null)]);
  if (error) throw new Error("Não foi possível carregar o perfil.");
  return data ? { ...(await naTela([data], id))[0], publicacoes: posts.count ?? 0 } : null;
}

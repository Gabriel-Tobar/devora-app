import "server-only";
import { cache } from "react";
import { comoModelo, type ModeloCapa } from "@/componentes/Capa";
import { ELOS, lerElo, lugares } from "@/lib/elos";
import { assinar, buscarPerfil } from "@/lib/livros/dados";
import { exigirConta } from "@/lib/supabase/servidor";
import type { Membro, PostDoFeed } from "@/lib/supabase/tipos";
import { arrobasEm, haQuanto, nomePublico, POR_PAGINA, simples } from "./regras";

export type Pessoa = { id: string; nome: string; arroba: string; bio: string; foto: string | null; xp: number; desde: string; eu: boolean; fundador: boolean };
export type PostNaTela = {
  id: string; respostaA: string | null; texto: string; trecho: string | null; data: string; quando: string; meu: boolean;
  /** Sem `modelo`, não é um livro da estante: é a estante toda ou outro assunto, e aparece sem capa. */
  livro: { titulo: string; autor: string; modelo: ModeloCapa | null; imagem: string | null } | null;
  imagem: { caminho: string; url: string | null } | null; link: string | null; privado: boolean; editado: boolean;
  autor: { id: string; nome: string; arroba: string; foto: string | null; xp: number; fundador: boolean };
  curtidas: number; respostas: number; curti: boolean;
  /** @ que aparecem no texto e existem, com o id de cada pessoa. */
  pessoas: Record<string, string>;
};
type Filtro = { p_autor?: string; p_post?: string; p_respostas_de?: string; p_antes?: string; p_limite?: number; p_busca?: string; p_para_mim?: boolean };

async function quemE(arrobas: string[]) {
  if (!arrobas.length) return {};
  const { supabase } = await exigirConta();
  const { data } = await supabase.from("membros").select("id, arroba").in("arroba", [...new Set(arrobas)].slice(0, 200));
  return Object.fromEntries(data?.map((m) => [m.arroba, m.id]) ?? []);
}

async function comImagens(linhas: PostDoFeed[], eu: string): Promise<PostNaTela[]> {
  const [fotos, capas, imagens, pessoas] = await Promise.all([
    assinar("fotos", linhas.flatMap((p) => p.foto_path ?? [])), assinar("capas", linhas.flatMap((p) => p.livro_capa_path ?? [])),
    assinar("publicacoes", linhas.flatMap((p) => p.imagem_path ?? [])), quemE(linhas.flatMap((p) => arrobasEm(p.texto)))]);
  return linhas.map((p) => ({
    id: p.id, respostaA: p.resposta_a, texto: p.texto, trecho: p.trecho, data: p.created_at, quando: haQuanto(p.created_at), meu: p.user_id === eu,
    livro: p.livro_titulo ? {
      titulo: p.livro_titulo, autor: p.livro_autor ?? "", modelo: p.livro_capa_modelo ? comoModelo(p.livro_capa_modelo) : null,
      imagem: (p.livro_capa_path && capas.get(p.livro_capa_path)) || null,
    } : null,
    imagem: p.imagem_path ? { caminho: p.imagem_path, url: imagens.get(p.imagem_path) ?? null } : null,
    link: p.link, privado: p.privado, editado: Boolean(p.editado_em),
    autor: { id: p.user_id, nome: nomePublico(p.nome), arroba: p.arroba, foto: (p.foto_path && fotos.get(p.foto_path)) || null, xp: p.xp, fundador: p.fundador },
    curtidas: Number(p.curtidas), respostas: Number(p.respostas), curti: p.curti, pessoas,
  }));
}

/** Para telas em que a comunidade é só uma parte: se ela falhar, o resto abre. */
export const lerFeedSePuder = (filtro: Filtro) => lerFeed(filtro).then((f) => f.posts, (e) => { console.error(e); return null; });

export async function lerFeed(filtro: Filtro = {}) {
  const { supabase, id } = await exigirConta();
  // Um a mais só para saber se ainda há o que mostrar.
  const limite = filtro.p_limite ?? POR_PAGINA;
  // Como GET, uma queda rápida da rede é repetida sozinha. A busca vai no corpo, para não ficar no endereço.
  const { data, error } = await supabase.rpc("feed", { ...filtro, p_limite: limite + 1 }, { get: !filtro.p_busca });
  if (error) throw new Error("Não foi possível carregar a comunidade.", { cause: error });
  return { posts: await comImagens(data.slice(0, limite), id), temMais: data.length > limite };
}

async function naTela(membros: Membro[], eu: string): Promise<Pessoa[]> {
  const fotos = await assinar("fotos", membros.flatMap((m) => m.foto_path ?? []));
  return membros.map((m) => ({
    id: m.id, nome: nomePublico(m.nome), arroba: m.arroba, bio: m.bio, foto: (m.foto_path && fotos.get(m.foto_path)) || null,
    xp: m.xp, desde: m.created_at, eu: m.id === eu, fundador: m.fundador,
  }));
}

/** Todo mundo da comunidade, do mais novo para o mais antigo. */
export const listarPessoas = cache(async (limite = 500) => {
  const { supabase, id } = await exigirConta();
  const { data, error } = await supabase.from("membros").select("*").order("created_at", { ascending: false }).limit(limite);
  if (error) throw new Error("Não foi possível carregar os perfis.");
  return naTela(data, id);
});

export type Classificado = Pessoa & { lugar: number };

/** Pessoas por XP, na comunidade toda ou só no elo de quem está vendo, com o lugar da pessoa nas duas. */
export async function lerClassificacao(soMeuElo: boolean, limite: number) {
  const [{ supabase, id }, perfil] = await Promise.all([exigirConta(), buscarPerfil()]);
  const { indice } = lerElo(perfil.xp), acimaDoElo = ELOS[indice + 1]?.de ?? 2 ** 31 - 1;
  const naFrente = () => supabase.from("membros").select("id", { count: "exact", head: true }).gt("xp", perfil.xp);
  const todos = supabase.from("membros").select("*", { count: "exact" });
  const [{ data, count, error }, geral, elo, eu] = await Promise.all([
    (soMeuElo ? todos.gte("xp", ELOS[indice].de).lt("xp", acimaDoElo) : todos).order("xp", { ascending: false }).order("created_at").limit(limite),
    naFrente(), naFrente().lt("xp", acimaDoElo), supabase.from("membros").select("*").eq("id", id).single()]);
  const falha = error ?? geral.error ?? elo.error ?? eu.error;
  if (falha || !data || !eu.data) throw new Error("Não foi possível carregar a classificação.", { cause: falha });
  const [pessoas, [minha]] = await Promise.all([naTela(data, id), naTela([eu.data], id)]), ordem = lugares(pessoas.map((p) => p.xp));
  return {
    lista: pessoas.map((p, i): Classificado => ({ ...p, lugar: ordem[i] })), total: count ?? pessoas.length, eu: minha,
    meuLugar: { geral: (geral.count ?? 0) + 1, elo: (elo.count ?? 0) + 1 },
  };
}

export async function buscarPessoas(busca: string) {
  const b = simples(busca);
  return (await listarPessoas()).filter((p) => simples(`${p.nome} @${p.arroba} ${p.bio}`).includes(b));
}

export type LivroFavorito = { titulo: string; autor: string; modelo: ModeloCapa; imagem: string | null };

/** Os livros que a pessoa escolheu mostrar, do favorito mais novo para o mais antigo. */
export async function favoritosDe(quem: string): Promise<LivroFavorito[]> {
  const { supabase } = await exigirConta();
  const { data } = await supabase.rpc("favoritos", { p_pessoa: quem }, { get: true });
  const capas = await assinar("capas", data?.flatMap((l) => l.capa_path ?? []) ?? []);
  return (data ?? []).map((l) => ({ titulo: l.titulo, autor: l.autor, modelo: comoModelo(l.capa_modelo), imagem: (l.capa_path && capas.get(l.capa_path)) || null }));
}

export async function buscarPessoa(quem: string) {
  const { supabase, id } = await exigirConta();
  const [{ data, error }, posts, devorados] = await Promise.all([
    supabase.from("membros").select("*").eq("id", quem).maybeSingle(),
    supabase.from("posts").select("id", { count: "exact", head: true }).eq("user_id", quem).is("resposta_a", null),
    supabase.rpc("devorados", { p_pessoa: quem }, { get: true })]);
  if (error) throw new Error("Não foi possível carregar o perfil.");
  return data ? { ...(await naTela([data], id))[0], publicacoes: posts.count ?? 0, devorados: Number(devorados.data ?? 0) } : null;
}

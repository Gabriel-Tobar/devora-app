"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { comoModelo } from "@/componentes/Capa";
import { lerFeed } from "@/lib/comunidade/dados";
import { cortarTrecho, problemaNoPost } from "@/lib/comunidade/regras";
import { ehUuid } from "@/lib/livros/regras";
import { exigirConta } from "@/lib/supabase/servidor";
import type { Resposta } from "../livros-acoes";

const FALHOU = { erro: "Não deu para concluir. Tente de novo." };

export type NovoPost = { texto: string; livro?: string | null; grifo?: string | null; respostaA?: string | null };

/** Livro e grifo são buscados aqui, pela conta da pessoa: a tela só manda o id. */
export async function publicar(p: NovoPost): Promise<Resposta> {
  const texto = String(p.texto ?? "").trim();
  if ([p.livro, p.grifo, p.respostaA].some((id) => id && !ehUuid(id))) return FALHOU;
  const { supabase } = await exigirConta();

  const grifo = p.grifo ? (await supabase.from("highlights").select("texto, book_id").eq("id", p.grifo).maybeSingle()).data : null;
  if (p.grifo && !grifo) return { erro: "Esse grifo não existe mais." };
  const problema = problemaNoPost(texto, Boolean(grifo));
  if (problema) return { erro: problema };
  const idLivro = grifo?.book_id ?? p.livro;
  const livro = idLivro ? (await supabase.from("books").select("titulo, autor, capa_modelo, capa_path").eq("id", idLivro).maybeSingle()).data : null;
  if (idLivro && !livro) return { erro: "Esse livro não está mais na sua estante." };

  const { error } = await supabase.from("posts").insert({
    texto, resposta_a: p.respostaA || null, trecho: grifo ? cortarTrecho(grifo.texto) : null,
    ...(livro ? { livro_titulo: livro.titulo.slice(0, 300), livro_autor: livro.autor.slice(0, 300), livro_capa_modelo: comoModelo(livro.capa_modelo), livro_capa_path: livro.capa_path } : {}),
  });
  if (error?.code === "P0429") return { erro: "Você publicou bastante agora há pouco. Espere alguns minutos." };
  if (error?.code === "23503") return { erro: "Essa publicação foi apagada." };
  if (error) return FALHOU;
  revalidatePath("/comunidade", "layout");
  return { ok: p.respostaA ? "Resposta publicada." : "Publicado." };
}

export async function curtir(id: string, sim: boolean): Promise<Resposta> {
  if (!ehUuid(id)) return FALHOU;
  const { supabase, id: eu } = await exigirConta();
  const { error } = sim
    ? await supabase.from("curtidas").insert({ post_id: id })
    : await supabase.from("curtidas").delete().eq("post_id", id).eq("user_id", eu);
  if (error && error.code !== "23505") return FALHOU;
  revalidatePath("/comunidade", "layout");
  return {};
}

export async function apagarPost(id: string, voltar: boolean): Promise<Resposta> {
  if (!ehUuid(id)) return FALHOU;
  const { supabase, id: eu } = await exigirConta();
  const { error } = await supabase.from("posts").delete().eq("id", id).eq("user_id", eu);
  if (error) return FALHOU;
  revalidatePath("/comunidade", "layout");
  if (voltar) redirect("/comunidade");
  return {};
}

export async function maisPosts(antes: string, autor?: string) {
  if (Number.isNaN(Date.parse(antes)) || (autor && !ehUuid(autor))) return { posts: [], temMais: false };
  return lerFeed({ p_antes: antes, ...(autor ? { p_autor: autor } : {}) });
}

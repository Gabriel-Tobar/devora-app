"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { comoModelo } from "@/componentes/Capa";
import { lerFeed, lerFeedSePuder, type PostNaTela } from "@/lib/comunidade/dados";
import { ASSUNTO_MAXIMO, cortarTrecho, ESTANTE_TODA, lerLink, plural, problemaNoPost, type EscolhaDeLivro } from "@/lib/comunidade/regras";
import { ehUuid } from "@/lib/livros/regras";
import { exigirConta } from "@/lib/supabase/servidor";
import type { Resposta } from "../livros-acoes";

const FALHOU = { erro: "Não deu para concluir. Tente de novo." };

/** `livro`: "", "estante", "outro" (com `assunto`), "manter" (só ao editar) ou o id de um livro da pessoa. */
export type DadosDoPost = { texto: string; livro?: EscolhaDeLivro; assunto?: string; link?: string; imagem?: string | null };
type Conta = Awaited<ReturnType<typeof exigirConta>>;
type CamposLivro = { livro_titulo: string | null; livro_autor: string | null; livro_capa_modelo: string | null; livro_capa_path: string | null };

/** O livro é buscado aqui, pela conta da pessoa: a tela só manda o id. */
async function lerLivro({ supabase }: Conta, escolha: EscolhaDeLivro | null | undefined, assunto = ""): Promise<{ erro: string } | { campos: Partial<CamposLivro> }> {
  const so = (livro_titulo: string | null, livro_autor: string | null = null) => ({ campos: { livro_titulo, livro_autor, livro_capa_modelo: null, livro_capa_path: null } });
  if (escolha === "manter") return { campos: {} };
  if (!escolha) return so(null);
  if (escolha === "estante") {
    const { count } = await supabase.from("books").select("id", { count: "exact", head: true }).is("apagado_em", null);
    return count ? so(ESTANTE_TODA, plural(count, "livro", "livros")) : { erro: "Sua estante ainda está vazia." };
  }
  if (escolha === "outro") {
    const a = String(assunto).trim();
    return !a ? { erro: "Escreva qual é o livro ou assunto." } : a.length > ASSUNTO_MAXIMO ? { erro: `Use até ${ASSUNTO_MAXIMO} caracteres no livro ou assunto.` } : so(a);
  }
  const l = ehUuid(escolha) ? (await supabase.from("books").select("titulo, autor, capa_modelo, capa_path").eq("id", escolha).is("apagado_em", null).maybeSingle()).data : null;
  if (!l) return { erro: "Esse livro não está mais na sua estante." };
  return { campos: { livro_titulo: l.titulo.slice(0, 300), livro_autor: l.autor.slice(0, 300), livro_capa_modelo: comoModelo(l.capa_modelo), livro_capa_path: l.capa_path } };
}

function lerCampos(p: DadosDoPost, eu: string, temTrecho: boolean) {
  const texto = String(p.texto ?? "").trim(), digitado = String(p.link ?? "").trim(), link = digitado ? lerLink(digitado) : null;
  if (digitado && !link) return { erro: "Confira o link. Ele precisa ser o endereço de um site." };
  const imagem = p.imagem || null, [dona, arquivo] = imagem?.split("/") ?? [];
  if (imagem && (dona !== eu || !arquivo?.endsWith(".jpg") || !ehUuid(arquivo.slice(0, -4)) || imagem.split("/").length !== 2)) return FALHOU;
  const problema = problemaNoPost(texto, temTrecho || Boolean(imagem ?? link));
  return problema ? { erro: problema } : { campos: { texto, link, imagem_path: imagem } };
}

export async function publicar(p: DadosDoPost & { grifo?: string | null; respostaA?: string | null }): Promise<Resposta> {
  if ([p.grifo, p.respostaA].some((id) => id && !ehUuid(id))) return FALHOU;
  const conta = await exigirConta(), { supabase, id: eu } = conta;
  const grifo = p.grifo ? (await supabase.from("highlights").select("texto, book_id").eq("id", p.grifo).maybeSingle()).data : null;
  if (p.grifo && !grifo) return { erro: "Esse grifo não existe mais." };
  const lido = lerCampos(p, eu, Boolean(grifo));
  if ("erro" in lido) return lido;
  const livro = await lerLivro(conta, grifo?.book_id ?? (p.livro === "manter" ? "" : p.livro), p.assunto);
  if ("erro" in livro) return livro;

  const { error } = await supabase.from("posts").insert({ ...lido.campos, ...livro.campos, resposta_a: p.respostaA || null, trecho: grifo ? cortarTrecho(grifo.texto) : null });
  if (error?.code === "P0429") return { erro: "Você publicou bastante agora há pouco. Espere alguns minutos." };
  // 42501: a publicação ficou privada; 23503: foi apagada.
  if (p.respostaA && (error?.code === "23503" || error?.code === "42501")) return { erro: "Essa publicação não está mais disponível." };
  if (error) return FALHOU;
  revalidatePath("/", "layout");
  return { ok: p.respostaA ? "Comentário publicado." : "Publicado." };
}

type ComPost = Resposta & { post?: PostNaTela };
// A mudança já foi salva: se a releitura falhar, isso não pode virar erro na tela.
const atual = async (id: string) => (await lerFeedSePuder({ p_post: id, p_limite: 1 }))?.[0];

export async function editarPost(id: string, p: DadosDoPost): Promise<ComPost> {
  if (!ehUuid(id)) return FALHOU;
  const conta = await exigirConta(), { supabase, id: eu } = conta;
  const { data: antes } = await supabase.from("posts").select("trecho, imagem_path").eq("id", id).eq("user_id", eu).maybeSingle();
  if (!antes) return { erro: "Essa publicação não existe mais." };
  const lido = lerCampos(p, eu, Boolean(antes.trecho));
  if ("erro" in lido) return lido;
  const livro = await lerLivro(conta, p.livro ?? "manter", p.assunto);
  if ("erro" in livro) return livro;
  const { data, error } = await supabase.from("posts").update({ ...lido.campos, ...livro.campos }).eq("id", id).select("id");
  if (error || !data.length) return FALHOU;
  if (antes.imagem_path && antes.imagem_path !== lido.campos.imagem_path) await supabase.storage.from("publicacoes").remove([antes.imagem_path]);
  revalidatePath("/", "layout");
  return { ok: "Alterações salvas.", post: await atual(id) };
}

export async function mudarPrivado(id: string, privado: boolean): Promise<ComPost> {
  if (!ehUuid(id)) return FALHOU;
  const { supabase, id: eu } = await exigirConta();
  const { data, error } = await supabase.from("posts").update({ privado: privado === true }).eq("id", id).eq("user_id", eu).select("id");
  if (error || !data.length) return FALHOU;
  revalidatePath("/", "layout");
  return { ok: privado ? "Agora só você vê." : "Todo mundo pode ver de novo.", post: await atual(id) };
}

export async function curtir(id: string, sim: boolean): Promise<Resposta> {
  if (!ehUuid(id)) return FALHOU;
  const { supabase, id: eu } = await exigirConta();
  const { error } = sim
    ? await supabase.from("curtidas").insert({ post_id: id })
    : await supabase.from("curtidas").delete().eq("post_id", id).eq("user_id", eu);
  if (error && error.code !== "23505") return FALHOU;
  revalidatePath("/", "layout");
  return {};
}

export async function apagarPost(id: string, voltar: boolean): Promise<Resposta> {
  if (!ehUuid(id)) return FALHOU;
  const { supabase, id: eu } = await exigirConta();
  const { data, error } = await supabase.from("posts").delete().eq("id", id).eq("user_id", eu).select("imagem_path");
  if (error) return FALHOU;
  const imagem = data[0]?.imagem_path;
  if (imagem) await supabase.storage.from("publicacoes").remove([imagem]);
  revalidatePath("/", "layout");
  if (voltar) redirect("/comunidade");
  return {};
}

export async function maisPosts(antes: string, autor?: string, busca?: string) {
  if (Number.isNaN(Date.parse(antes)) || (autor && !ehUuid(autor))) return { posts: [], temMais: false };
  return lerFeed({ p_antes: antes, ...(autor ? { p_autor: autor } : {}), ...(busca ? { p_busca: String(busca).slice(0, 80) } : {}) });
}

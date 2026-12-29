"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { MODELOS } from "@/componentes/Capa";
import { CATALOGO, enderecoDaCapa } from "@/lib/dicas/catalogo";
import { DIAS_PARA_RELER } from "@/lib/elos";
import { aoMudarStatus, ehFixa, ehUuid, FORMATOS, juntarEtiquetas, lerFixas, oQueFalta, STATUS, textoFalta, type CamposLivro, type Formato } from "@/lib/livros/regras";
import { exigirConta } from "@/lib/supabase/servidor";

export type Resposta = { erro?: string; ok?: string };
const FALHOU = { erro: "Não deu para salvar. Tente de novo." };

const problemaNoNome = (nome: string) =>
  !nome ? "Falta: nome da pasta." : nome.length > 80 ? "Use até 80 caracteres no nome." : null;

export async function criarPasta(_: Resposta, dados: FormData): Promise<Resposta> {
  const nome = String(dados.get("nome") ?? "").trim();
  const problema = problemaNoNome(nome);
  if (problema) return { erro: problema };
  const { supabase } = await exigirConta();
  const { data, error } = await supabase.from("folders").insert({ nome }).select("id").single();
  if (error) return FALHOU;
  revalidatePath("/", "layout");
  redirect(`/estante/${data.id}`);
}

/** As fixas não são linhas em folders: nome e "oculta" ficam no perfil. */
async function mudarFixas(mudanca: Partial<Record<string, { nome?: string; oculta?: boolean }>>) {
  const { supabase, id } = await exigirConta();
  const { data } = await supabase.from("profiles").select("pastas_fixas").eq("id", id).single();
  if (!data) return false;
  const atuais = lerFixas(data.pastas_fixas);
  const novas = Object.fromEntries(Object.values(atuais).map((f) => {
    const { nome, oculta } = { ...f, ...mudanca[f.id] };
    return [f.id, { nome, oculta }];
  }));
  const r = await supabase.from("profiles").update({ pastas_fixas: novas }).eq("id", id).select("id");
  return !r.error && r.data.length === 1;
}

export async function renomearPasta(id: string, nomeNovo: string): Promise<Resposta> {
  const nome = nomeNovo.trim();
  const problema = problemaNoNome(nome);
  if (problema) return { erro: problema };
  if (ehFixa(id)) {
    if (!(await mudarFixas({ [id]: { nome } }))) return FALHOU;
  } else {
    const { supabase } = await exigirConta();
    const { data, error } = await supabase.from("folders").update({ nome }).eq("id", id).select("id");
    if (error || data.length !== 1) return FALHOU;
  }
  revalidatePath("/", "layout");
  return { ok: "Nome salvo." };
}

/** Os livros continuam na estante. Pasta fixa some, e dá para trazer de volta. */
export async function apagarPasta(id: string, voltar = false): Promise<Resposta> {
  if (ehFixa(id)) {
    if (!(await mudarFixas({ [id]: { oculta: true } }))) return FALHOU;
  } else {
    const { supabase } = await exigirConta();
    const { error } = await supabase.from("folders").delete().eq("id", id);
    if (error) return FALHOU;
  }
  revalidatePath("/", "layout");
  if (voltar) redirect("/estante");
  return { ok: "Pasta apagada." };
}

export async function apagarTodasAsPastas(): Promise<Resposta> {
  const { supabase, id } = await exigirConta();
  const { error } = await supabase.from("folders").delete().eq("user_id", id);
  if (error || !(await mudarFixas({ todos: { oculta: true }, "quero-ler": { oculta: true } }))) return FALHOU;
  revalidatePath("/", "layout");
  return { ok: "Pastas apagadas. Os livros continuam na estante." };
}

export async function trazerPastasFixas(): Promise<Resposta> {
  if (!(await mudarFixas({ todos: { oculta: false }, "quero-ler": { oculta: false } }))) return FALHOU;
  revalidatePath("/", "layout");
  return { ok: "Pastas de volta." };
}

export type PedidoSalvar = CamposLivro & { id: string; novo: boolean; arquivo?: { path: string; formato: Formato } };

/** Cria ou edita. O arquivo e a capa já foram enviados do navegador para o Storage. */
export async function salvarLivro(p: PedidoSalvar): Promise<Resposta> {
  const { supabase } = await exigirConta();
  const { data: atual } = p.novo ? { data: null } : await supabase.from("books").select("*").eq("id", p.id).maybeSingle();
  if (!p.novo && !atual) return { erro: "Esse livro não existe mais." };
  if (p.novo && !p.arquivo) return { erro: "Falta: arquivo." };
  if (!(p.status in STATUS) || (p.arquivo && !FORMATOS.includes(p.arquivo.formato))) return FALHOU;

  const campos = {
    titulo: p.titulo.trim().slice(0, 300), autor: p.autor.trim().slice(0, 300), genero: p.genero.trim().slice(0, 80),
    paginas: p.paginas, folder_id: p.folder_id, status: p.status,
    etiquetas: juntarEtiquetas(p.etiquetas).slice(0, 20),
    capa_path: p.capa_path, capa_modelo: MODELOS.find((m) => m === p.capa_modelo) ?? null,
  };
  const falta = oQueFalta(campos, Boolean(p.arquivo ?? atual?.arquivo_path));
  if (falta.length) return { erro: textoFalta(falta) };

  const linha = {
    ...campos,
    ...(p.arquivo ? { arquivo_path: p.arquivo.path, formato: p.arquivo.formato } : {}),
    ...aoMudarStatus(atual ?? { status: "fila", iniciado_em: null, progresso: 0, pagina_atual: 0 }, p.status, p.paginas, new Date().toISOString()),
  };
  const { data, error } = p.novo
    ? await supabase.from("books").insert({ id: p.id, ...linha }).select("id")
    : await supabase.from("books").update(linha).eq("id", p.id).select("id");
  if (error || data.length !== 1) return FALHOU;

  // Troca de capa ou de arquivo: o antigo não serve mais.
  if (atual?.capa_path && atual.capa_path !== p.capa_path) await supabase.storage.from("capas").remove([atual.capa_path]);
  if (atual?.arquivo_path && p.arquivo && atual.arquivo_path !== p.arquivo.path)
    await supabase.storage.from("livros").remove([atual.arquivo_path]);
  revalidatePath("/", "layout");
  return { ok: "Salvo." };
}

/** O livro some da estante, mas dá para desfazer. Uma hora depois, listarLivros apaga de vez. */
export async function apagarLivro(id: string): Promise<Resposta> {
  return marcarApagado(id, new Date().toISOString());
}
export async function trazerLivro(id: string): Promise<Resposta> {
  return marcarApagado(id, null);
}
async function marcarApagado(id: string, apagado_em: string | null): Promise<Resposta> {
  if (!ehUuid(id)) return FALHOU;
  const { supabase } = await exigirConta();
  const { data, error } = await supabase.from("books").update({ apagado_em }).eq("id", id).select("id");
  if (error || !data.length) return { erro: apagado_em ? "Não deu para excluir. Tente de novo." : "Esse livro não volta mais." };
  revalidatePath("/", "layout");
  return {};
}

/** Guarda uma cópia da capa oficial no balde da pessoa. Se não der, o livro entra com a capa pronta. */
async function copiarCapa(imagem: number) {
  const { supabase, id } = await exigirConta();
  try {
    const r = await fetch(enderecoDaCapa(imagem), { signal: AbortSignal.timeout(6000), cache: "no-store" });
    if (!r.ok || !r.headers.get("content-type")?.startsWith("image/jpeg")) return null;
    const dados = await r.arrayBuffer();
    if (dados.byteLength > 3 * 1024 * 1024) return null;
    const caminho = `${id}/${crypto.randomUUID()}.jpg`;
    const { error } = await supabase.storage.from("capas").upload(caminho, dados, { contentType: "image/jpeg" });
    return error ? null : caminho;
  } catch { return null; }
}

/** Os três botões da recomendação. A resposta fica guardada e já aparece outra. */
export async function responderIndicacao(titulo: string, resposta: "quero" | "ja_li" | "nao_curti"): Promise<Resposta & { livro?: string }> {
  let livro: string | undefined;
  const i = CATALOGO.find((c) => c.titulo === titulo);
  if (!i || !["quero", "ja_li", "nao_curti"].includes(resposta)) return FALHOU;
  const { supabase } = await exigirConta();
  const agora = new Date().toISOString();
  if (resposta !== "nao_curti") {
    const { data: tem } = await supabase.from("books").select("id").eq("titulo", i.titulo).is("apagado_em", null).limit(1);
    livro = tem?.[0]?.id;
    if (!livro) {
      const capa_path = await copiarCapa(i.imagem);
      const { data: novo, error } = await supabase.from("books").insert({
        titulo: i.titulo, autor: i.autor, genero: i.genero, capa_modelo: i.capa, capa_path,
        ...(resposta === "ja_li" ? { status: "devorado" as const, progresso: 100, iniciado_em: agora, concluido_em: agora } : {}),
      }).select("id").single();
      if (error) {
        if (capa_path) await supabase.storage.from("capas").remove([capa_path]);
        return FALHOU;
      }
      livro = novo.id;
    }
  }
  const { error } = await supabase.from("recommendations")
    .insert({ titulo: i.titulo, autor: i.autor, motivo: i.resumo, resposta, respondida_em: agora });
  if (error) return FALHOU;
  revalidatePath("/", "layout");
  return { livro };
}

/** Guarda o livro em uma pasta da pessoa ou, com null, tira da pasta. A RLS confere se livro e pasta são dela. */
export async function moverLivro(id: string, pasta: string | null): Promise<Resposta> {
  if (!ehUuid(id) || (pasta !== null && !ehUuid(pasta))) return FALHOU;
  const { supabase } = await exigirConta();
  const { data, error } = await supabase.from("books").update({ folder_id: pasta }).eq("id", id).select("id");
  if (error || !data.length) return FALHOU;
  revalidatePath("/", "layout");
  return {};
}

/** Tira um grifo ou uma anotação. As anotações feitas em um grifo continuam. */
export async function removerTrecho(tipo: "grifo" | "anotacao", id: string): Promise<Resposta> {
  if (!ehUuid(id) || (tipo !== "grifo" && tipo !== "anotacao")) return FALHOU;
  const { supabase } = await exigirConta();
  const { error } = await supabase.from(tipo === "grifo" ? "highlights" : "notes").delete().eq("id", id);
  if (error) return FALHOU;
  revalidatePath("/", "layout");
  return {};
}

export async function terminarLivro(id: string): Promise<Resposta> {
  if (!ehUuid(id)) return FALHOU;
  const { supabase } = await exigirConta();
  const ganhos = () => supabase.from("ganhos").select("id", { count: "exact", head: true }).eq("alvo", id);
  const [{ data: l }, antes] = await Promise.all([supabase.from("books").select("*").eq("id", id).maybeSingle(), ganhos()]);
  if (!l) return FALHOU;
  const { error } = await supabase.from("books")
    .update({ status: "devorado", ...aoMudarStatus(l, "devorado", l.paginas, new Date().toISOString()) }).eq("id", id);
  if (error) return FALHOU;
  const depois = await ganhos();
  revalidatePath("/", "layout");
  // O XP aparece sozinho no aviso. Aqui só se explica quando ele não vem.
  return { ok: depois.count !== null && depois.count === antes.count && l.status !== "devorado" ? `${l.titulo} devorado! Ele já deu XP há menos de ${DIAS_PARA_RELER} dias.` : `${l.titulo} devorado!` };
}

/** Recomeça um livro terminado. O XP da leitura anterior continua. */
export async function relerLivro(id: string): Promise<Resposta> {
  if (!ehUuid(id)) return FALHOU;
  const { supabase } = await exigirConta();
  const { data: l } = await supabase.from("books").select("*").eq("id", id).eq("status", "devorado").maybeSingle();
  if (!l) return FALHOU;
  const { error } = await supabase.from("books")
    .update({ status: "devorando", ...aoMudarStatus(l, "devorando", l.paginas, new Date().toISOString()), relendo: true }).eq("id", id);
  if (error) return FALHOU;
  revalidatePath("/", "layout");
  return { ok: "Boa releitura! O livro voltou para o começo." };
}

/** O livro favorito aparece no perfil público, só com título, autor e capa. */
export async function favoritar(id: string, sim: boolean): Promise<Resposta> {
  if (!ehUuid(id)) return FALHOU;
  const { supabase } = await exigirConta();
  const { data, error } = await supabase.from("books").update({ favorito_em: sim ? new Date().toISOString() : null }).eq("id", id).select("titulo");
  if (error || !data.length) return FALHOU;
  revalidatePath("/", "layout");
  return { ok: sim ? `${data[0].titulo} está nos seus favoritos e aparece no seu perfil.` : `${data[0].titulo} saiu dos favoritos.` };
}

export async function darNota(id: string, nota: number | null): Promise<Resposta> {
  if (nota !== null && ![1, 2, 3, 4, 5].includes(nota)) return FALHOU;
  const { supabase } = await exigirConta();
  const { error } = await supabase.from("books").update({ nota }).eq("id", id);
  if (error) return FALHOU;
  revalidatePath(`/livro/${id}`);
  return {};
}

export async function anotar(id: string, _: Resposta, dados: FormData): Promise<Resposta> {
  const texto = String(dados.get("texto") ?? "").trim().slice(0, 5000);
  const pagina = Number(dados.get("pagina")) || null;
  if (!texto) return { erro: "Escreva a anotação antes de salvar." };
  if (pagina !== null && (!Number.isInteger(pagina) || pagina < 1)) return { erro: "Confira o número da página." };
  const { supabase } = await exigirConta();
  const highlight_id = String(dados.get("grifo") ?? "") || null;
  const { error } = await supabase.from("notes").insert({ book_id: id, texto, pagina, highlight_id });
  if (error) return FALHOU;
  revalidatePath("/", "layout");
  return { ok: "Anotação salva." };
}

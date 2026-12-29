"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { MODELOS } from "@/componentes/Capa";
import { aoMudarStatus, FORMATOS, oQueFalta, STATUS, textoFalta, type CamposLivro, type Formato } from "@/lib/livros/regras";
import { exigirConta } from "@/lib/supabase/servidor";

export type Resposta = { erro?: string; ok?: string };
const FALHOU = { erro: "Não deu para salvar. Tente de novo." };

export async function criarPasta(_: Resposta, dados: FormData): Promise<Resposta> {
  const nome = String(dados.get("nome") ?? "").trim();
  if (!nome) return { erro: "Falta: nome da pasta." };
  if (nome.length > 80) return { erro: "Use até 80 caracteres no nome." };
  const { supabase } = await exigirConta();
  const { data, error } = await supabase.from("folders").insert({ nome }).select("id").single();
  if (error) return FALHOU;
  revalidatePath("/", "layout");
  redirect(`/estante/${data.id}`);
}

export async function apagarPasta(id: string): Promise<Resposta> {
  const { supabase } = await exigirConta();
  const { error } = await supabase.from("folders").delete().eq("id", id);
  if (error) return FALHOU;
  revalidatePath("/", "layout");
  redirect("/estante");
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
    etiquetas: p.etiquetas.slice(0, 20).map((e) => e.slice(0, 40)),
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

export async function apagarLivro(id: string): Promise<Resposta> {
  const { supabase } = await exigirConta();
  // A linha sai primeiro: se algo falhar depois, sobra no máximo um arquivo solto, nunca um livro quebrado.
  const { data, error } = await supabase.from("books").delete().eq("id", id).select("capa_path, arquivo_path");
  if (error || !data.length) return { erro: "Não deu para apagar. Tente de novo." };
  const [l] = data;
  if (l.capa_path) await supabase.storage.from("capas").remove([l.capa_path]);
  if (l.arquivo_path) await supabase.storage.from("livros").remove([l.arquivo_path]);
  revalidatePath("/", "layout");
  redirect("/estante");
}

export async function terminarLivro(id: string): Promise<Resposta> {
  const { supabase } = await exigirConta();
  const { data: l } = await supabase.from("books").select("*").eq("id", id).maybeSingle();
  if (!l) return FALHOU;
  const { error } = await supabase.from("books")
    .update({ status: "devorado", ...aoMudarStatus(l, "devorado", l.paginas, new Date().toISOString()) }).eq("id", id);
  if (error) return FALHOU;
  revalidatePath("/", "layout");
  return { ok: "Devorado!" };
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
  const { error } = await supabase.from("notes").insert({ book_id: id, texto, pagina });
  if (error) return FALHOU;
  revalidatePath("/", "layout");
  return { ok: "Anotação salva." };
}

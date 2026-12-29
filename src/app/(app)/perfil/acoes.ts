"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { BIO_MAXIMA } from "@/lib/comunidade/regras";
import { exigirConta } from "@/lib/supabase/servidor";

export type EstadoPerfil = { erro?: string; ok?: string };

export async function salvarPerfil(_: EstadoPerfil, dados: FormData): Promise<EstadoPerfil> {
  const nome = String(dados.get("nome") ?? "").trim();
  if (!nome) return { erro: "Falta: nome." };
  if (nome.length > 120) return { erro: "Use até 120 caracteres no nome." };

  const bio = String(dados.get("bio") ?? "").replace(/\r\n/g, "\n").trim();
  if (bio.length > BIO_MAXIMA) return { erro: `Use até ${BIO_MAXIMA} caracteres na bio.` };

  const { supabase, id } = await exigirConta();
  const { data, error } = await supabase.from("profiles").update({ nome, bio }).eq("id", id).select("id");
  if (error || data.length !== 1) return { erro: "Não deu para salvar. Tente de novo." };
  revalidatePath("/", "layout");
  return { ok: "Salvo." };
}

/** Guarda o caminho da foto já enviada, ou tira a foto com `null`. */
export async function salvarFoto(caminho: string | null): Promise<EstadoPerfil> {
  const { supabase, id } = await exigirConta();
  const { data: antes } = await supabase.from("profiles").select("foto_path").eq("id", id).single();
  const { data, error } = await supabase.from("profiles").update({ foto_path: caminho }).eq("id", id).select("id");
  if (error || data.length !== 1) return { erro: "Não deu para salvar a foto. Tente de novo." };
  if (antes?.foto_path && antes.foto_path !== caminho) await supabase.storage.from("fotos").remove([antes.foto_path]);
  revalidatePath("/", "layout");
  return { ok: caminho ? "Foto atualizada." : "Foto removida." };
}

export async function sair(escopo: "local" | "global") {
  const { supabase } = await exigirConta();
  await supabase.auth.signOut({ scope: escopo === "global" ? "global" : "local" });
  redirect("/login");
}

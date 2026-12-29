"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirConta } from "@/lib/supabase/servidor";

export type EstadoPerfil = { erro?: string; ok?: string };

export async function salvarPerfil(_: EstadoPerfil, dados: FormData): Promise<EstadoPerfil> {
  const nome = String(dados.get("nome") ?? "").trim();
  if (!nome) return { erro: "Falta: nome." };
  if (nome.length > 120) return { erro: "Use até 120 caracteres no nome." };

  const { supabase, id } = await exigirConta();
  const { data, error } = await supabase.from("profiles").update({ nome }).eq("id", id).select("id");
  if (error || data.length !== 1) return { erro: "Não deu para salvar. Tente de novo." };
  revalidatePath("/perfil");
  return { ok: "Salvo." };
}

export async function sair() {
  const { supabase } = await exigirConta();
  // Só este aparelho: os outros continuam logados.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}

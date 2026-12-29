"use server";

import { revalidatePath } from "next/cache";
import { lerPreferencias, type Preferencias } from "@/lib/leitor";
import { exigirConta } from "@/lib/supabase/servidor";

export async function salvarPreferencias(p: Preferencias) {
  const { supabase, id } = await exigirConta();
  const { data, error } = await supabase.from("profiles").update({ preferencias_leitor: lerPreferencias(p) }).eq("id", id).select("id");
  if (error || data.length !== 1) return { erro: "Não deu para salvar. Tente de novo." };
  revalidatePath("/", "layout");
  return { ok: "Ajustes salvos." };
}

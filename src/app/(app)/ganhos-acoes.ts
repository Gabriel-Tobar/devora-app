"use server";

import { revalidatePath } from "next/cache";
import { exigirConta } from "@/lib/supabase/servidor";

/** XP da primeira visita do dia. O banco conta uma vez só, no horário de São Paulo. */
export async function entrarHoje(): Promise<{ ok: boolean }> {
  const { supabase } = await exigirConta();
  const { data, error } = await supabase.rpc("entrar_hoje");
  if (error) return { ok: false };
  if (data > 0) revalidatePath("/", "layout");
  return { ok: true };
}

/** O aviso do selo já apareceu: não precisa vir de novo em outro aparelho. */
export async function verSelo(selo: string) {
  const { supabase, id } = await exigirConta();
  await supabase.from("selos").update({ visto: true }).eq("user_id", id).eq("selo", selo);
}

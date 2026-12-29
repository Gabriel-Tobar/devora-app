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

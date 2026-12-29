"use server";

import { revalidatePath } from "next/cache";
import { lerTrecho, posicaoValida } from "@/lib/leitura/conta";
import { CORES } from "@/lib/leitor";
import { exigirConta } from "@/lib/supabase/servidor";

export type Lugar = { posicao: string; progresso: number; pagina: number };

/** Guarda onde a pessoa está. Livro da fila passa a Devorando; Devorado continua assim. */
export async function guardarLugar(id: string, l: Lugar, saindo = false) {
  if (!posicaoValida(l.posicao) || !(l.progresso >= 0 && l.progresso <= 1) || !Number.isInteger(l.pagina) || l.pagina < 0) return { ok: false };
  const { supabase } = await exigirConta();
  const { data: livro } = await supabase.from("books").select("status, iniciado_em").eq("id", id).maybeSingle();
  if (!livro) return { ok: false };
  const { error } = await supabase.from("books").update({
    posicao: l.posicao,
    ...(livro.status === "devorado" ? {} : { progresso: Math.round(l.progresso * 10000) / 100, pagina_atual: l.pagina }),
    ...(livro.status === "fila" ? { status: "devorando" as const, iniciado_em: livro.iniciado_em ?? new Date().toISOString() } : {}),
  }).eq("id", id);
  // Durante a leitura não: remontaria a página a cada virada.
  if (saindo) revalidatePath("/", "layout");
  return { ok: !error };
}

export async function criarGrifo(livro: string, g: { texto: string; cor: string; posicao: string; pagina: number }) {
  const texto = g.texto.trim().slice(0, 5000);
  if (!texto || !CORES.includes(g.cor) || !lerTrecho(g.posicao)) return null;
  const { supabase } = await exigirConta();
  const { data } = await supabase.from("highlights")
    .insert({ book_id: livro, texto, cor: g.cor, posicao: g.posicao, pagina: g.pagina }).select("id, cor, posicao").single();
  revalidatePath(`/livro/${livro}`);
  return data;
}

export async function mudarGrifo(id: string, cor: string) {
  if (!CORES.includes(cor)) return false;
  const { supabase } = await exigirConta();
  const { data } = await supabase.from("highlights").update({ cor }).eq("id", id).select("id");
  return data?.length === 1;
}

/** As anotações feitas no grifo continuam no livro. */
export async function tirarGrifo(id: string) {
  const { supabase } = await exigirConta();
  const { data } = await supabase.from("highlights").delete().eq("id", id).select("id");
  return data?.length === 1;
}

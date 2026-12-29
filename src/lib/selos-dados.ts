import "server-only";
import { cache } from "react";
import { hojeEmSaoPaulo } from "@/lib/dicas/escolha";
import { exigirConta } from "@/lib/supabase/servidor";
import { faseDoEvento, seloDoEvento, SELOS, type SeloNaTela } from "./selos";

export const listarEventos = cache(async () => {
  const { supabase } = await exigirConta();
  const { data } = await supabase.from("eventos").select("*").order("de");
  return data ?? []; // sem eventos, o resto da tela continua
});

const porExtenso = (d: string) => new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "America/Sao_Paulo" }).format(new Date(d));

/** Nome e desenho dos selos, na ordem pedida. */
export async function descreverSelos(ids: string[]): Promise<SeloNaTela[]> {
  const eventos = ids.some((id) => !SELOS.some((s) => s.id === id)) ? await listarEventos() : [], hoje = hojeEmSaoPaulo();
  return ids.flatMap((id) => {
    const evento = eventos.find((e) => e.id === id);
    return SELOS.find((s) => s.id === id) ?? (evento ? seloDoEvento(evento, hoje) : []);
  });
}

/** O que a pessoa já ganhou, do mais novo para o mais antigo. */
export async function selosDe(pessoa: string): Promise<SeloNaTela[]> {
  const { supabase } = await exigirConta();
  const { data } = await supabase.from("selos").select("selo, created_at").eq("user_id", pessoa).order("created_at", { ascending: false });
  const dias = new Map(data?.map((s) => [s.selo, porExtenso(s.created_at)]));
  return (await descreverSelos([...dias.keys()])).map((s) => ({ ...s, ganhoEm: dias.get(s.id) }));
}

/** Todos os selos para quem está vendo os próprios: os ganhos, os que faltam (com quanto falta) e os eventos que ainda valem. */
export async function meusSelos() {
  const { supabase, id } = await exigirConta();
  const [ganhos, andamento, eventos] = await Promise.all([selosDe(id), supabase.rpc("andamento_dos_selos", {}, { get: true }), listarEventos()]);
  const hoje = hojeEmSaoPaulo();
  const completo = (s: SeloNaTela): SeloNaTela => {
    const conta = andamento.data?.find((a) => a.selo === s.id);
    return { ...s, ganhoEm: ganhos.find((g) => g.id === s.id)?.ganhoEm, feito: conta?.feito, meta: conta?.meta };
  };
  return {
    acoes: SELOS.map(completo),
    eventos: eventos.filter((e) => faseDoEvento(e, hoje) !== "passou" || ganhos.some((g) => g.id === e.id)).map((e) => completo(seloDoEvento(e, hoje))),
    ganhos: ganhos.length,
  };
}

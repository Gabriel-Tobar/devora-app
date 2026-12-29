import "server-only";
import { after } from "next/server";
import { cache } from "react";
import { comoModelo } from "@/componentes/Capa";
import { juntarEtiquetas, lerFixas } from "@/lib/livros/regras";
import { exigirConta } from "@/lib/supabase/servidor";
import type { Livro } from "@/lib/supabase/tipos";

const VALIDADE = 60 * 60; // URLs assinadas valem uma hora
const REUSO = 30 * 60 * 1000;
// Com o mesmo endereço, o navegador não baixa a capa de novo a cada tela.
// Só chega aqui caminho que a RLS já deixou a pessoa ler.
type Balde = "capas" | "fotos" | "publicacoes";
const assinadas = new Map<string, { url: string; ate: number }>();

export type LivroNaTela = Livro & { capaUrl: string | null };

/** Endereço temporário de cada imagem, por caminho. */
export async function assinar(balde: Balde, todos: string[]) {
  const agora = Date.now();
  const urls = new Map<string, string>();
  const caminhos = [...new Set(todos)].filter((c) => {
    const g = assinadas.get(`${balde}/${c}`);
    if (!g || g.ate < agora) return true;
    urls.set(c, g.url);
    return false;
  });
  if (caminhos.length) {
    const { supabase } = await exigirConta();
    const { data } = await supabase.storage.from(balde).createSignedUrls(caminhos, VALIDADE);
    data?.forEach((u) => { 
      if (!u.path || !u.signedUrl) return;
      urls.set(u.path, u.signedUrl);
      assinadas.set(`${balde}/${u.path}`, { url: u.signedUrl, ate: agora + REUSO });
    });
    if (assinadas.size > 2000) assinadas.clear();
  }
  return urls;
}

export async function comCapas(livros: Livro[]): Promise<LivroNaTela[]> {
  const urls = await assinar("capas", livros.flatMap((l) => l.capa_path ?? []));
  return livros.map((l) => ({ ...l, capaUrl: (l.capa_path && urls.get(l.capa_path)) || null }));
}

export const propsCapa = (l: LivroNaTela) =>
  ({ titulo: l.titulo, autor: l.autor, modelo: comoModelo(l.capa_modelo), imagem: l.capaUrl });

/** Depois deste tempo, o livro apagado não volta mais e os arquivos dele saem do Storage. */
const PRAZO_DESFAZER = 60 * 60 * 1000;

async function apagarDeVez(supabase: Awaited<ReturnType<typeof exigirConta>>["supabase"], livros: Livro[]) {
  // A linha sai primeiro: se algo falhar depois, sobra no máximo um arquivo solto, nunca um livro quebrado.
  const { data } = await supabase.from("books").delete().in("id", livros.map((l) => l.id)).not("apagado_em", "is", null).select("capa_path, arquivo_path");
  const capas = data?.flatMap((l) => l.capa_path ?? []) ?? [], arquivos = data?.flatMap((l) => l.arquivo_path ?? []) ?? [];
  if (capas.length) await supabase.storage.from("capas").remove(capas);
  if (arquivos.length) await supabase.storage.from("livros").remove(arquivos);
}

export const listarLivros = cache(async () => {
  const { supabase } = await exigirConta();
  const { data, error } = await supabase.from("books").select("*").order("created_at", { ascending: false });
  if (error) throw new Error("Não foi possível carregar os livros.");
  const vencidos = data.filter((l) => l.apagado_em && Date.parse(l.apagado_em) < Date.now() - PRAZO_DESFAZER);
  if (vencidos.length) after(() => apagarDeVez(supabase, vencidos));
  return comCapas(data.filter((l) => !l.apagado_em));
});

export const listarPastas = cache(async () => {
  const { supabase } = await exigirConta();
  const { data, error } = await supabase.from("folders").select("*").order("created_at");
  if (error) throw new Error("Não foi possível carregar as pastas.");
  return data;
});

export const etiquetasUsadas = async () => juntarEtiquetas((await listarLivros()).flatMap((l) => l.etiquetas));

export async function buscarLivro(id: string) {
  const { supabase } = await exigirConta();
  const { data, error } = await supabase.from("books").select("*").eq("id", id).is("apagado_em", null).maybeSingle();
  if (error) throw new Error("Não foi possível carregar o livro.");
  return data ? (await comCapas([data]))[0] : null;
}

export const buscarPerfil = cache(async () => {
  const { supabase, id, email } = await exigirConta();
  const [{ data, error }, membro, ganho] = await Promise.all([
    supabase.from("profiles").select("nome, bio, foto_path, preferencias_leitor, pastas_fixas, verificado_em").eq("id", id).single(),
    supabase.from("membros").select("xp, arroba, fundador, selos(selo, visto)").eq("id", id).single(),
    supabase.from("ganhos").select("id, tipo").order("created_at", { ascending: false }).limit(1).maybeSingle()]);
  if (error || membro.error) throw new Error("Não foi possível carregar o perfil.");
  const foto = data.foto_path ? (await assinar("fotos", [data.foto_path])).get(data.foto_path) ?? null : null;
  const { xp, arroba, fundador, selos } = membro.data;
  return {
    id, email, nome: data.nome, bio: data.bio, foto, preferencias: data.preferencias_leitor, fixas: lerFixas(data.pastas_fixas), comecou: Boolean(data.verificado_em),
    xp, arroba, fundador, ganho: ganho.data, selos: selos.map((s) => s.selo), selosNovos: selos.filter((s) => !s.visto).map((s) => s.selo),
  };
});

/** Primeiros passos. Quem completa os quatro não vê mais a lista, mesmo que depois apague um livro. */
export const buscarPassos = cache(async () => {
  const [perfil, { supabase, id }] = await Promise.all([buscarPerfil(), exigirConta()]);
  if (perfil.comecou) return [];
  const [livros, pastas] = await Promise.all([listarLivros(), listarPastas()]);
  const passos = [
    { feito: livros.length > 0, href: "/adicionar", nome: "Adicione seu primeiro livro", ajuda: "EPUB, PDF e outros formatos." },
    { feito: pastas.length > 0, href: "/estante?nova=1", nome: "Crie uma pasta", ajuda: "Separe por gênero, autor ou como quiser." },
    { feito: Boolean(perfil.foto), href: "/perfil", nome: "Coloque uma foto", ajuda: "Ela aparece no menu e no perfil." },
    { feito: Object.keys(perfil.preferencias).length > 0, href: "/configuracoes", nome: "Ajuste a leitura", ajuda: "Tamanho do texto, fundo e cor da letra." },
  ];
  if (passos.some((p) => !p.feito)) return passos;
  after(async () => { await supabase.from("profiles").update({ verificado_em: new Date().toISOString() }).eq("id", id).is("verificado_em", null); });
  return [];
});

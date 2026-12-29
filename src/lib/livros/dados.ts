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
type Balde = "capas" | "fotos";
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

export const listarLivros = cache(async () => {
  const { supabase } = await exigirConta();
  const { data, error } = await supabase.from("books").select("*").order("created_at", { ascending: false });
  if (error) throw new Error("Não foi possível carregar os livros.");
  return comCapas(data);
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
  const { data, error } = await supabase.from("books").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error("Não foi possível carregar o livro.");
  return data ? (await comCapas([data]))[0] : null;
}

export const buscarPerfil = cache(async () => {
  const { supabase, id, email } = await exigirConta();
  const { data, error } = await supabase.from("profiles").select("nome, bio, foto_path, preferencias_leitor, pastas_fixas, verificado_em").eq("id", id).single();
  if (error) throw new Error("Não foi possível carregar o perfil.");
  const foto = data.foto_path ? (await assinar("fotos", [data.foto_path])).get(data.foto_path) ?? null : null;
  return { id, email, nome: data.nome, bio: data.bio, foto, preferencias: data.preferencias_leitor, fixas: lerFixas(data.pastas_fixas), verificadoEm: data.verificado_em };
});

/** Primeiros passos e selo. Quem completa os quatro fica verificado para sempre, mesmo que depois apague um livro. */
export const buscarPassos = cache(async () => {
  const [perfil, { supabase, id }] = await Promise.all([buscarPerfil(), exigirConta()]);
  if (perfil.verificadoEm) return { passos: [], verificado: true };
  const [livros, pastas] = await Promise.all([listarLivros(), listarPastas()]);
  const passos = [
    { feito: livros.length > 0, href: "/adicionar", nome: "Adicione seu primeiro livro", ajuda: "EPUB, PDF e outros formatos." },
    { feito: pastas.length > 0, href: "/estante?nova=1", nome: "Crie uma pasta", ajuda: "Separe por gênero, autor ou como quiser." },
    { feito: Boolean(perfil.foto), href: "/perfil", nome: "Coloque uma foto", ajuda: "Ela aparece no menu e no perfil." },
    { feito: Object.keys(perfil.preferencias).length > 0, href: "/configuracoes", nome: "Ajuste a leitura", ajuda: "Tamanho do texto, fundo e cor da letra." },
  ];
  const verificado = passos.every((p) => p.feito);
  if (verificado) after(async () => { await supabase.from("profiles").update({ verificado_em: new Date().toISOString() }).eq("id", id).is("verificado_em", null); });
  return { passos, verificado };
});

import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "../../src/lib/supabase/tipos";

const env = (nome: string) => {
  const v = process.env[nome];
  if (!v) throw new Error(`Falta ${nome} no .env.local`);
  return v;
};
const novo = () =>
  createClient<Database>(env("NEXT_PUBLIC_SUPABASE_URL"), env("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
    { auth: { persistSession: false, autoRefreshToken: false } });

const a = novo(), b = novo(), anonimo = novo();
let idA = "", idB = "", pastaB = "", livroB = "", grifoB = "", arquivoB = "";
const TABELAS = ["folders", "books", "highlights", "notes", "recommendations", "push_subscriptions"] as const;

function ok<T>(r: { data: T; error: { message: string } | null }) {
  if (r.error) throw new Error(r.error.message);
  return r.data as NonNullable<T>;
}

beforeAll(async () => {
  const [ra, rb] = await Promise.all([
    a.auth.signInWithPassword({ email: env("E2E_EMAIL_A"), password: env("E2E_SENHA_A") }),
    b.auth.signInWithPassword({ email: env("E2E_EMAIL_B"), password: env("E2E_SENHA_B") }),
  ]);
  if (ra.error || rb.error) throw ra.error ?? rb.error;
  idA = ra.data.user!.id; idB = rb.data.user!.id;

  pastaB = ok(await b.from("folders").insert({ nome: "Da B" }).select("id").single()).id;
  livroB = ok(await b.from("books").insert({ titulo: "T", autor: "A", folder_id: pastaB }).select("id").single()).id;
  grifoB = ok(await b.from("highlights").insert({ book_id: livroB, texto: "x", cor: "#FF9A6E", posicao: "p" }).select("id").single()).id;
  ok(await b.from("notes").insert({ book_id: livroB, highlight_id: grifoB, texto: "n" }).select("id"));
  ok(await b.from("recommendations").insert({ titulo: "T", autor: "A", motivo: "M" }).select("id"));
  ok(await b.from("push_subscriptions").insert({ endpoint: `https://push.test/${crypto.randomUUID()}`, chaves: {} }).select("id"));
  arquivoB = `${idB}/teste-${crypto.randomUUID()}.txt`;
  ok(await b.storage.from("livros").upload(arquivoB, new Blob(["segredo"])));
});

afterAll(async () => {
  if (!idB) return;
  await b.storage.from("livros").remove([arquivoB]);
  for (const t of ["books", "folders", "recommendations", "push_subscriptions"] as const) {
    await b.from(t).delete().eq("user_id", idB);
  }
});

describe("isolamento no Supabase de verdade", () => {
  it.each(TABELAS)("%s: B enxerga o seu, A não enxerga nem mexe", async (t) => {
    expect(ok(await b.from(t).select("id")).length).toBeGreaterThan(0);
    expect(ok(await a.from(t).select("id").eq("user_id", idB))).toEqual([]);
    expect(ok(await a.from(t).update({ created_at: new Date().toISOString() }).eq("user_id", idB).select("id"))).toEqual([]);
    expect(ok(await a.from(t).delete().eq("user_id", idB).select("id"))).toEqual([]);
  });

  it.each([...TABELAS, "profiles"] as const)("%s: sem login, acesso negado", async (t) => {
    expect((await anonimo.from(t).select("id")).error?.code).toBe("42501");
  });

  it("cada conta vê só o próprio perfil", async () => {
    expect(ok(await a.from("profiles").select("id"))).toEqual([{ id: idA }]);
    expect(ok(await a.from("profiles").update({ nome: "invadido" }).eq("id", idB).select("id"))).toEqual([]);
  });

  it("A não cria em nome de B nem aponta para o que é de B", async () => {
    expect((await a.from("folders").insert({ nome: "x", user_id: idB })).error?.code).toBe("42501");
    expect((await a.from("books").insert({ titulo: "T", autor: "A", folder_id: pastaB })).error?.code).toBe("23503");
    expect((await a.from("notes").insert({ book_id: livroB, texto: "x" })).error?.code).toBe("23503");
  });

  it("arquivos de B: A não baixa, não lista, não assina URL, não envia e não apaga", async () => {
    const s = a.storage.from("livros");
    expect((await s.download(arquivoB)).error).toBeTruthy();
    expect((await s.createSignedUrl(arquivoB, 60)).error).toBeTruthy();
    expect((await s.list(idB)).data ?? []).toEqual([]);
    expect((await s.upload(`${idB}/invasao.txt`, new Blob(["x"]))).error).toBeTruthy();
    await s.remove([arquivoB]);
    expect((await b.storage.from("livros").download(arquivoB)).error).toBeNull();
    const publica = await fetch(b.storage.from("livros").getPublicUrl(arquivoB).data.publicUrl);
    expect(publica.ok).toBe(false);
  });

  it("publicação privada: A não vê o texto nem a imagem, e volta a ver quando fica pública", async () => {
    const imagem = `${idB}/${crypto.randomUUID()}.jpg`, balde = (c: typeof a) => c.storage.from("publicacoes");
    ok(await balde(b).upload(imagem, new Blob(["x"], { type: "image/jpeg" }), { contentType: "image/jpeg" }));
    const p = ok(await b.from("posts").insert({ texto: "só minha", imagem_path: imagem, privado: true }).select("id").single()).id;
    try {
      const ver = async () => ok(await a.rpc("feed", { p_post: p })).length;
      expect(await ver()).toBe(0);
      expect((await balde(a).createSignedUrl(imagem, 60)).error).toBeTruthy();
      expect((await a.from("posts").insert({ texto: "x", resposta_a: p })).error?.code).toBe("42501");
      ok(await b.from("posts").update({ privado: false }).eq("id", p).select("id"));
      expect(await ver()).toBe(1);
      expect((await balde(a).createSignedUrl(imagem, 60)).error).toBeNull();
      expect(ok(await a.from("posts").update({ texto: "invadido" }).eq("id", p).select("id"))).toEqual([]);
      await balde(a).remove([imagem]);
      expect((await balde(b).download(imagem)).error).toBeNull();
    } finally {
      await b.from("posts").delete().eq("id", p);
      await balde(b).remove([imagem]);
    }
  });

  it("favorito: A vê título e capa enquanto B deixa, e nunca o livro", async () => {
    const capa = `${idB}/${crypto.randomUUID()}.jpg`, assina = async () => (await a.storage.from("capas").createSignedUrl(capa, 60)).error;
    ok(await b.storage.from("capas").upload(capa, new Blob(["x"], { type: "image/jpeg" }), { contentType: "image/jpeg" }));
    try {
      ok(await b.from("books").update({ capa_path: capa }).eq("id", livroB).select("id"));
      expect(await assina()).toBeTruthy();
      ok(await b.from("books").update({ favorito_em: new Date().toISOString() }).eq("id", livroB).select("id"));
      expect(ok(await a.rpc("favoritos", { p_pessoa: idB }))).toEqual([{ titulo: "T", autor: "A", capa_modelo: null, capa_path: capa }]);
      expect(await assina()).toBeNull();
      expect(ok(await a.from("books").select("id").eq("id", livroB))).toEqual([]);
      expect((await anonimo.rpc("favoritos", { p_pessoa: idB })).error?.code).toBe("42501");
      ok(await b.from("books").update({ favorito_em: null, capa_path: null }).eq("id", livroB).select("id"));
      expect(await assina()).toBeTruthy();
    } finally { await b.storage.from("capas").remove([capa]); }
  });

  it("selos: ninguém escreve o próprio, nem se torna fundador", async () => {
    expect((await a.from("selos").insert({ user_id: idA, selo: "boca-cheia" })).error?.code).toBe("42501");
    expect((await a.from("membros").update({ fundador: true }).eq("id", idA)).error?.code).toBe("42501");
    expect((await a.from("eventos").update({ ate: "2099-01-01" }).eq("id", "virada-2027")).error?.code).toBe("42501");
  });

  it("XP: só o banco escreve", async () => {
    expect((await a.from("membros").update({ xp: 9999 }).eq("id", idA)).error?.code).toBe("42501");
    expect((await a.from("ganhos").insert({ user_id: idA, tipo: "dia", chave: "x", pontos: 25 })).error?.code).toBe("42501");
  });
});

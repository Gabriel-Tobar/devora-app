import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

const id = (n: number) => `${n}`.repeat(8) + "-0000-4000-8000-000000000000";
const [ANA, BIA, TESTE] = [id(1), id(2), id(3)];
const db = new PGlite();

const como = <T = Record<string, unknown>>(quem: string | null, sql: string) => db.transaction(async (tx) => {
  await tx.exec(`set local role ${quem ? "authenticated" : "anon"};`);
  await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [quem ?? ""]);
  return tx.query<T>(sql);
});
const publicar = async (quem: string, texto: string, mais = "") =>
  (await como<{ id: string }>(quem, `insert into posts (texto${mais && ", resposta_a"}) values ('${texto}'${mais && `, '${mais}'`}) returning id`)).rows[0].id;

let post = "";
beforeAll(async () => {
  await db.exec(readFileSync("testes/banco/supabase-minimo.sql", "utf8"));
  for (const f of readdirSync("supabase/migrations").sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
  await db.exec(`insert into auth.users values ('${ANA}', '{"nome":"Ana"}'), ('${BIA}', '{"nome":"Bia"}'), ('${TESTE}', '{"nome":"Teste"}');
    update membros set oculto = true where id = '${TESTE}';
    insert into storage.objects (bucket_id, name) values ('fotos', '${ANA}/a.jpg'), ('fotos', '${ANA}/velha.jpg'), ('capas', '${ANA}/c.jpg'), ('capas', '${ANA}/privada.jpg'), ('livros', '${ANA}/l.epub');`);
  await como(ANA, `update profiles set bio = 'Leio de tudo', foto_path = '${ANA}/a.jpg' where id = '${ANA}'`);
  post = await publicar(ANA, "Oi, gente");
});

describe("comunidade", () => {
  it("o perfil público acompanha o privado, que continua fechado", async () => {
    expect((await como(BIA, "select nome, bio, verificado from membros order by nome")).rows)
      .toEqual([{ nome: "Ana", bio: "Leio de tudo", verificado: false }, { nome: "Bia", bio: "", verificado: false }]);
    expect((await como(BIA, "select id from profiles")).rows).toEqual([{ id: BIA }]);
  });

  it("ninguém muda o perfil público, nem o próprio, direto", async () => {
    await expect(como(ANA, "update membros set oculto = false, verificado = true")).rejects.toThrow(/permission denied/);
    await expect(como(ANA, "delete from membros")).rejects.toThrow(/permission denied/);
  });

  it.each(["membros", "posts", "curtidas"])("%s: sem login, acesso negado", async (t) => {
    await expect(como(null, `select * from ${t}`)).rejects.toThrow(/permission denied/);
  });
  it("feed: sem login, acesso negado", async () => { await expect(como(null, "select * from feed()")).rejects.toThrow(/permission denied/); });

  it("curte uma vez, em seu nome, e tira a curtida", async () => {
    await como(BIA, `insert into curtidas (post_id) values ('${post}')`);
    await expect(como(BIA, `insert into curtidas (post_id) values ('${post}')`)).rejects.toThrow(/duplicate/);
    await expect(como(BIA, `insert into curtidas (post_id, user_id) values ('${post}', '${ANA}')`)).rejects.toThrow(/permission denied/);
    expect((await como(BIA, "select curtidas::int, curti from feed()")).rows).toEqual([{ curtidas: 1, curti: true }]);
    expect((await como(ANA, "select curtidas::int, curti from feed()")).rows).toEqual([{ curtidas: 1, curti: false }]);
    expect((await como(ANA, "delete from curtidas")).affectedRows).toBe(0);
    expect((await como(BIA, "delete from curtidas")).affectedRows).toBe(1);
  });

  it("publica só em seu nome, não edita e não apaga o que é de outra pessoa", async () => {
    await expect(como(BIA, `insert into posts (texto, user_id) values ('x', '${ANA}')`)).rejects.toThrow(/permission denied/);
    await expect(como(ANA, "update posts set texto = 'x'")).rejects.toThrow(/permission denied/);
    expect((await como(BIA, "delete from posts")).affectedRows).toBe(0);
    await expect(como(ANA, "insert into posts (texto) values ('  ')")).rejects.toThrow(/check constraint/);
    await expect(como(BIA, `insert into posts (texto, livro_capa_path) values ('x', '${ANA}/privada.jpg')`)).rejects.toThrow(/check constraint/);
  });

  it("respostas ficam fora do feed, em ordem, e saem com a publicação", async () => {
    const p = await publicar(BIA, "Pergunta");
    await publicar(ANA, "Primeira", p); await publicar(BIA, "Segunda", p);
    expect((await como(ANA, "select texto, respostas::int from feed()")).rows).toEqual([{ texto: "Pergunta", respostas: 2 }, { texto: "Oi, gente", respostas: 0 }]);
    expect((await como(ANA, `select texto from feed(p_respostas_de => '${p}')`)).rows).toEqual([{ texto: "Primeira" }, { texto: "Segunda" }]);
    expect((await como(ANA, `select texto from feed(p_autor => '${ANA}')`)).rows).toEqual([{ texto: "Oi, gente" }]);
    await como(BIA, `delete from posts where id = '${p}'`);
    expect((await db.query("select texto from posts")).rows).toEqual([{ texto: "Oi, gente" }]);
  });

  it("conta oculta e comunidade não se enxergam", async () => {
    const p = await publicar(TESTE, "teste");
    expect((await como(TESTE, "select nome from membros")).rows).toEqual([{ nome: "Teste" }]);
    expect((await como(TESTE, "select texto from feed()")).rows).toEqual([{ texto: "teste" }]);
    expect((await como(ANA, `select texto from feed(p_post => '${p}')`)).rows).toEqual([]);
    await expect(como(ANA, `insert into curtidas (post_id) values ('${p}')`)).rejects.toThrow(/row-level security/);
  });

  it("imagens: só a foto atual e a capa publicada", async () => {
    const ver = async () => (await como<{ name: string }>(BIA, "select name from storage.objects order by name")).rows.map((r) => r.name.split("/")[1]);
    expect(await ver()).toEqual(["a.jpg"]);
    await como(ANA, `insert into posts (texto, livro_titulo, livro_capa_path) values ('Li', 'Dom', '${ANA}/c.jpg')`);
    expect(await ver()).toEqual(["a.jpg", "c.jpg"]);
    expect((await como(BIA, "delete from storage.objects")).affectedRows).toBe(0);
  });

  it("freia muitas publicações seguidas", async () => {
    await expect((async () => { for (let i = 0; i < 21; i++) await publicar(BIA, `n${i}`); })()).rejects.toThrow(/muitas publicacoes/);
  });
});

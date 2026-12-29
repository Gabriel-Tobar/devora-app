import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

// Roda as migrações reais em um Postgres local (PGlite), com o mínimo do
// Supabase simulado. O teste contra o projeto de verdade está em testes/e2e.
const ANA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const BIA = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const TABELAS = ["folders", "books", "highlights", "notes", "recommendations", "push_subscriptions"];

const db = new PGlite();

async function como<T = Record<string, unknown>>(quem: string | null, sql: string) {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role ${quem ? "authenticated" : "anon"};`);
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [quem ?? ""]);
    return tx.query<T>(sql);
  });
}

beforeAll(async () => {
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth; create schema storage;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create table storage.buckets (id text primary key, name text, public boolean,
      file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid primary key default gen_random_uuid(),
      bucket_id text, name text);
    alter table storage.objects enable row level security;
    create function storage.foldername(name text) returns text[] language sql immutable as
      $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
    grant usage on schema public, auth, storage to anon, authenticated;
    grant all on storage.objects to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
  `);
  for (const f of readdirSync("supabase/migrations").sort()) {
    await db.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
  }
  await db.exec(`insert into auth.users values ('${ANA}', '{"nome":"Ana"}'), ('${BIA}', '{}');`);

  for (const [quem, n] of [[ANA, "1"], [BIA, "2"]] as const) {
    const id = (t: string) => `${t}000000${n}-0000-4000-8000-000000000000`;
    await como(quem, `insert into folders (id, nome) values ('${id("1")}', 'Pasta')`);
    await como(quem, `insert into books (id, folder_id, titulo, autor) values ('${id("2")}', '${id("1")}', 'T', 'A')`);
    await como(quem, `insert into highlights (id, book_id, texto, cor, posicao) values ('${id("3")}', '${id("2")}', 'x', '#FF9A6E', 'p')`);
    await como(quem, `insert into notes (book_id, highlight_id, texto) values ('${id("2")}', '${id("3")}', 'n')`);
    await como(quem, `insert into recommendations (titulo, autor, motivo) values ('T', 'A', 'M')`);
    await como(quem, `insert into push_subscriptions (endpoint, chaves) values ('https://push/${n}', '{}')`);
    await como(quem, `insert into storage.objects (bucket_id, name) values ('livros', '${quem}/livro.epub')`);
  }
});

const PASTA_BIA = "10000002-0000-4000-8000-000000000000";
const LIVRO_ANA = "20000001-0000-4000-8000-000000000000";
const LIVRO_BIA = "20000002-0000-4000-8000-000000000000";
const GRIFO_BIA = "30000002-0000-4000-8000-000000000000";

describe("isolamento entre as duas contas", () => {
  it("toda tabela do schema público tem RLS ligada", async () => {
    const r = await db.query<{ relname: string }>(
      "select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity");
    expect(r.rows).toEqual([]);
  });

  it.each(TABELAS)("%s: lê só o que é seu", async (t) => {
    const r = await como<{ user_id: string }>(ANA, `select user_id from ${t}`);
    expect(r.rows).toEqual([{ user_id: ANA }]);
  });

  it.each(TABELAS)("%s: não apaga nem altera o que é da outra pessoa", async (t) => {
    expect((await como(ANA, `delete from ${t} where user_id = '${BIA}'`)).affectedRows).toBe(0);
    expect((await como(ANA, `update ${t} set created_at = now() where user_id = '${BIA}'`)).affectedRows).toBe(0);
  });

  it.each(TABELAS)("%s: não passa uma linha para a outra pessoa", async (t) => {
    await expect(como(ANA, `update ${t} set user_id = '${BIA}'`)).rejects.toThrow();
  });

  it("não cria nada em nome da outra pessoa", async () => {
    await expect(como(ANA, `insert into folders (user_id, nome) values ('${BIA}', 'x')`)).rejects.toThrow(/row-level security/);
  });

  it.each([...TABELAS, "profiles"])("%s: sem login, o acesso é negado", async (t) => {
    await expect(como(null, `select * from ${t}`)).rejects.toThrow(/permission denied/);
  });

  it("não aponta para pasta, livro ou grifo da outra pessoa", async () => {
    const fk = /foreign key/;
    await expect(como(ANA, `update books set folder_id = '${PASTA_BIA}'`)).rejects.toThrow(fk);
    await expect(como(ANA, `insert into highlights (book_id, texto, cor, posicao) values ('${LIVRO_BIA}', 'x', '#FF9A6E', 'p')`)).rejects.toThrow(fk);
    await expect(como(ANA, `insert into notes (book_id, texto) values ('${LIVRO_BIA}', 'x')`)).rejects.toThrow(fk);
    await expect(como(ANA, `insert into notes (book_id, highlight_id, texto) values ('${LIVRO_ANA}', '${GRIFO_BIA}', 'x')`)).rejects.toThrow(fk);
  });

  it("não aponta para arquivo da outra pessoa", async () => {
    await expect(como(ANA, `update books set arquivo_path = '${BIA}/livro.epub'`)).rejects.toThrow(/check constraint/);
    await expect(como(ANA, `update profiles set foto_path = '${BIA}/foto.png'`)).rejects.toThrow(/check constraint/);
  });

  it("arquivos: só vê, envia e apaga na própria pasta", async () => {
    expect((await como(ANA, "select name from storage.objects")).rows).toEqual([{ name: `${ANA}/livro.epub` }]);
    await expect(como(ANA, `insert into storage.objects (bucket_id, name) values ('livros', '${BIA}/x.epub')`)).rejects.toThrow(/row-level security/);
    expect((await como(ANA, `delete from storage.objects where name like '${BIA}%'`)).affectedRows).toBe(0);
    expect((await como(null, "select name from storage.objects")).rows).toEqual([]);
  });

  it("os três buckets são privados", async () => {
    const r = await db.query("select id, public from storage.buckets order by id");
    expect(r.rows).toEqual([
      { id: "capas", public: false }, { id: "fotos", public: false }, { id: "livros", public: false }]);
  });
});

describe("regras do banco", () => {
  it("o perfil nasce com a conta e cada pessoa só vê o seu", async () => {
    expect((await como(ANA, "select id, nome from profiles")).rows).toEqual([{ id: ANA, nome: "Ana" }]);
    expect((await como(ANA, `update profiles set nome = 'x' where id = '${BIA}'`)).affectedRows).toBe(0);
  });

  it("apagar a pasta não apaga o livro", async () => {
    await como(BIA, `delete from folders where id = '${PASTA_BIA}'`);
    const r = await como(BIA, "select folder_id, user_id from books");
    expect(r.rows).toEqual([{ folder_id: null, user_id: BIA }]);
  });

  it("tirar o grifo mantém a anotação; apagar o livro leva tudo", async () => {
    await como(BIA, "delete from highlights");
    expect((await como(BIA, "select highlight_id from notes")).rows).toEqual([{ highlight_id: null }]);
    await como(BIA, "delete from books");
    expect((await como(BIA, "select 1 from notes")).rows).toEqual([]);
    expect((await como(ANA, "select 1 from books")).rows).toHaveLength(1);
  });
});

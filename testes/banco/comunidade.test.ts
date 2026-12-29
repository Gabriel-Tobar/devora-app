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

  it.each(["membros", "posts", "curtidas", "devoracoes"])("%s: sem login, acesso negado", async (t) => {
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

  it("publica só em seu nome, não muda nem apaga o que é de outra pessoa", async () => {
    await expect(como(BIA, `insert into posts (texto, user_id) values ('x', '${ANA}')`)).rejects.toThrow(/permission denied/);
    expect((await como(BIA, "update posts set texto = 'x', privado = true")).affectedRows).toBe(0);
    await expect(como(ANA, "update posts set created_at = now()")).rejects.toThrow(/permission denied/);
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

  it("quem publicou edita, e a edição fica marcada", async () => {
    const p = await publicar(ANA, "Rascunho");
    await como(ANA, `update posts set privado = true where id = '${p}'`);
    await como(ANA, `update posts set privado = false where id = '${p}'`);
    expect((await como(ANA, `select editado_em from posts where id = '${p}'`)).rows).toEqual([{ editado_em: null }]);
    await como(ANA, `update posts set texto = 'Final', link = 'https://devora.app' where id = '${p}'`);
    expect((await como(BIA, `select texto, link, editado_em is not null as editado from feed(p_post => '${p}')`)).rows).toEqual([{ texto: "Final", link: "https://devora.app", editado: true }]);
    await expect(como(ANA, `update posts set link = 'javascript:alert(1)' where id = '${p}'`)).rejects.toThrow(/check constraint/);
    await expect(como(ANA, `update posts set imagem_path = '${BIA}/x.jpg' where id = '${p}'`)).rejects.toThrow(/check constraint/);
    await como(ANA, `delete from posts where id = '${p}'`);
  });

  it("publicação privada: só quem publicou vê, com respostas, curtidas e imagem", async () => {
    await db.exec(`insert into storage.objects (bucket_id, name) values ('publicacoes', '${ANA}/p.jpg')`);
    const p = (await como<{ id: string }>(ANA, `insert into posts (texto, imagem_path) values ('Segredo', '${ANA}/p.jpg') returning id`)).rows[0].id;
    const r = await publicar(BIA, "Vi", p), neta = await publicar(ANA, "Neta", r);
    await como(ANA, `insert into curtidas (post_id) values ('${p}')`);
    const imagem = async () => (await como(BIA, "select 1 from storage.objects where bucket_id = 'publicacoes'")).rows.length;
    expect(await imagem()).toBe(1);
    await como(ANA, `update posts set privado = true where id = '${p}'`);
    expect(await imagem()).toBe(0);
    for (const alvo of [p, neta]) expect((await como(BIA, `select id from feed(p_post => '${alvo}')`)).rows).toEqual([]);
    expect((await como(BIA, "select post_id from curtidas")).rows).toEqual([]);
    expect((await como(BIA, "select texto from feed(p_busca => 'segredo')")).rows).toEqual([]);
    expect((await como(BIA, `select texto from feed(p_post => '${r}')`)).rows).toEqual([{ texto: "Vi" }]); // a própria resposta continua dela
    await expect(publicar(BIA, "De novo", p)).rejects.toThrow(/row-level security/);
    await expect(como(BIA, `insert into curtidas (post_id) values ('${p}')`)).rejects.toThrow(/row-level security/);
    expect((await como(ANA, `select texto, respostas::int, privado from feed(p_post => '${p}')`)).rows).toEqual([{ texto: "Segredo", respostas: 1, privado: true }]);
    await como(ANA, `delete from posts where id = '${p}'`);
  });

  it("o @ sai do nome, sem repetir, e não muda depois", async () => {
    const [d, e, f] = [id(4), id(5), id(6)];
    await db.exec(`insert into auth.users values ('${d}', '{"nome":"José Conceição"}'), ('${e}', '{"nome":"Jose Conceicao"}'), ('${f}', '{}')`);
    const ver = async () => (await db.query<{ arroba: string }>(`select arroba from membros where id in ('${d}', '${e}', '${f}') order by id`)).rows.map((m) => m.arroba);
    expect(await ver()).toEqual(["joseconceicao", "joseconceicao2", "leitor"]);
    await como(d, "update profiles set nome = 'Zé'"); await como(f, "update profiles set nome = 'Lia Reis'");
    expect(await ver()).toEqual(["joseconceicao", "joseconceicao2", "liareis"]);
    await db.exec(`delete from auth.users where id in ('${d}', '${e}', '${f}')`);
  });

  it("busca sem acento e acha o que é para a pessoa", async () => {
    const p = await publicar(BIA, "Olha isso, @ana! Que ficção");
    const outro = await publicar(BIA, "@anabela não é ela"), r = await publicar(BIA, "Resposta", post);
    expect((await como(ANA, "select texto from feed(p_busca => 'FICCAO')")).rows).toEqual([{ texto: "Olha isso, @ana! Que ficção" }]);
    expect((await como(ANA, "select texto from feed(p_busca => '%')")).rows).toEqual([]);
    expect((await como(ANA, "select texto from feed(p_para_mim => true)")).rows).toEqual([{ texto: "Resposta" }, { texto: "Olha isso, @ana! Que ficção" }]);
    await como(BIA, `delete from posts where id in ('${p}', '${outro}', '${r}')`);
  });

  it("freia muitas publicações seguidas", async () => {
    await expect((async () => { for (let i = 0; i < 21; i++) await publicar(BIA, `n${i}`); })()).rejects.toThrow(/muitas publicacoes/);
  });
});

describe("mordômetro", () => {
  const xp = async () => (await como<{ xp: number }>(BIA, `select xp from membros where id = '${ANA}'`)).rows[0].xp;
  const livro = async (titulo: string, status = "devorando") =>
    (await como<{ id: string }>(ANA, `insert into books (titulo, autor, status) values ('${titulo}', 'Autora', '${status}') returning id`)).rows[0].id;
  const mudar = (l: string, status: string) => como(ANA, `update books set status = '${status}' where id = '${l}'`);

  it("terminar um livro dá 100 XP, uma vez por título, e todo mundo vê", async () => {
    const a = await livro("Água Viva"), repetido = await livro("agua viva "), b = await livro("Iracema", "fila");
    expect(await xp()).toBe(0);
    await mudar(a, "devorado"); await mudar(a, "devorado"); await mudar(repetido, "devorado");
    expect(await xp()).toBe(100);
    await mudar(b, "devorado");
    expect(await xp()).toBe(200);
    await mudar(b, "devorando");
    expect(await xp()).toBe(100);
    await como(ANA, `delete from books where id = '${a}'`);
    expect(await xp()).toBe(100);
  });

  it("livro que já entra como lido não dá pontos, e ninguém escreve o próprio XP", async () => {
    await livro("Já lido", "devorado");
    expect(await xp()).toBe(100);
    await expect(como(ANA, "update membros set xp = 9999")).rejects.toThrow(/permission denied/);
    await expect(como(ANA, `insert into devoracoes (user_id, book_id, chave) values ('${ANA}', '${ANA}', 'x')`)).rejects.toThrow(/permission denied/);
    expect((await como(BIA, "select * from devoracoes")).rows).toEqual([]);
  });
});

import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { SELOS } from "@/lib/selos";

const id = (n: number) => `${n}`.repeat(8) + "-0000-4000-8000-000000000000";
const [ANA, BIA, TESTE] = [id(1), id(2), id(3)];
const db = new PGlite();
const como = <T = Record<string, unknown>>(quem: string | null, sql: string) => db.transaction(async (tx) => {
  await tx.exec(`set local role ${quem ? "authenticated" : "anon"};`);
  await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [quem ?? ""]);
  return tx.query<T>(sql);
});
const selos = async (quem = ANA) => (await db.query<{ selo: string }>(`select selo from selos where user_id = '${quem}' order by selo`)).rows.map((s) => s.selo);
const livro = async (titulo: string, genero = "Romance") =>
  (await como<{ id: string }>(ANA, `insert into books (titulo, autor, genero, capa_path) values ('${titulo}', 'Alguém', '${genero}', '${ANA}/${titulo}.jpg') returning id`)).rows[0].id;
const situacao = (l: string, s: string) => como(ANA, `update books set status = '${s}' where id = '${l}'`);
const devorar = async (titulo: string, genero?: string) => { const l = await livro(titulo, genero); await situacao(l, "devorado"); return l; };
const andamento = async (selo: string) => (await como(ANA, `select feito, meta from andamento_dos_selos() where selo = '${selo}'`)).rows[0];

beforeAll(async () => {
  await db.exec(readFileSync("testes/banco/supabase-minimo.sql", "utf8"));
  for (const f of readdirSync("supabase/migrations").sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
  await db.exec(`insert into auth.users values ('${ANA}', '{"nome":"Ana"}'), ('${BIA}', '{"nome":"Bia"}'), ('${TESTE}', '{"nome":"Teste"}');
    update membros set oculto = true where id = '${TESTE}'; delete from eventos;`);
});
beforeEach(() => db.exec("delete from posts; delete from books; delete from ganhos; delete from selos; delete from eventos; update profiles set verificado_em = null; delete from storage.objects;"));

describe("favoritos e devorados", () => {
  it("a comunidade vê só título, autor e capa do que foi favoritado, do mais novo para o mais antigo", async () => {
    const [a, b] = [await livro("Dom"), await livro("Iracema")];
    await livro("Segredo");
    await como(ANA, `update books set favorito_em = now() - interval '1 hour' where id = '${a}'`);
    await como(ANA, `update books set favorito_em = now() where id = '${b}'`);
    const ver = async (quem: string) => (await como(quem, `select titulo from favoritos('${ANA}')`)).rows.map((l) => l.titulo);
    expect(await ver(BIA)).toEqual(["Iracema", "Dom"]);
    expect((await como(BIA, "select id from books")).rows).toEqual([]);
    expect(await ver(TESTE)).toEqual([]);
    await como(ANA, `update books set apagado_em = now() where id = '${b}'`);
    expect(await ver(BIA)).toEqual(["Dom"]);
    await expect(como(null, `select * from favoritos('${ANA}')`)).rejects.toThrow(/permission denied/);
  });

  it("a capa abre para os outros só enquanto o livro é favorito", async () => {
    const l = await livro("Dom");
    await db.exec(`insert into storage.objects (bucket_id, name) values ('capas', '${ANA}/Dom.jpg'), ('capas', '${ANA}/outra.jpg'), ('livros', '${ANA}/Dom.jpg')`);
    const ver = async (quem = BIA) => (await como(quem, "select bucket_id, name from storage.objects")).rows;
    expect(await ver()).toEqual([]);
    await como(ANA, `update books set favorito_em = now() where id = '${l}'`);
    expect(await ver()).toEqual([{ bucket_id: "capas", name: `${ANA}/Dom.jpg` }]);
    expect(await ver(TESTE)).toEqual([]);
    await como(ANA, `update books set favorito_em = null where id = '${l}'`);
    expect(await ver()).toEqual([]);
  });

  it("o total de devorados aparece para a comunidade", async () => {
    const l = await devorar("Dom"); await devorar("Iracema"); await livro("Na fila");
    const ver = async (quem: string) => Number((await como<{ devorados: number }>(quem, `select devorados('${ANA}')`)).rows[0].devorados);
    expect([await ver(BIA), await ver(ANA), await ver(TESTE)]).toEqual([2, 2, 0]);
    await como(ANA, `update books set apagado_em = now() where id = '${l}'`);
    expect(await ver(BIA)).toBe(1);
  });
});

describe("selos", () => {
  it("o banco e a tela conhecem os mesmos selos", async () => {
    const doBanco = (await como(ANA, "select selo from andamento_dos_selos()")).rows.map((s) => s.selo);
    expect([...doBanco, "coruja"].sort()).toEqual(SELOS.map((s) => s.id).sort());
  });

  it("o primeiro livro dá um selo, uma vez, e o quinto dá outro", async () => {
    const l = await devorar("Um");
    expect(await selos()).toEqual(["primeira-mordida"]);
    for (const t of ["Dois", "Três", "Quatro"]) await devorar(t);
    expect(await andamento("boca-cheia")).toEqual({ feito: 4, meta: 5 });
    await devorar("Cinco");
    expect(await selos()).toEqual(["boca-cheia", "primeira-mordida"]);
    await db.exec(`update ganhos set created_at = now() - interval '8 days' where alvo = '${l}'`);
    await como(ANA, `update books set relendo = true, status = 'devorando' where id = '${l}'`);
    await situacao(l, "devorado");
    expect(await selos()).toEqual(["bis", "boca-cheia", "primeira-mordida"]);
  });

  it("corrigir na hora devolve o selo; passado um dia, não", async () => {
    const l = await devorar("Sem querer");
    await situacao(l, "fila");
    expect(await selos()).toEqual([]);
    await situacao(l, "devorado");
    await db.exec("update ganhos set created_at = now() - interval '2 days'; update selos set created_at = now() - interval '2 days'");
    await situacao(l, "fila");
    expect(await selos()).toEqual(["primeira-mordida"]);
  });

  it("três gêneros diferentes, sem contar acento nem maiúscula", async () => {
    await devorar("A", "Ficção"); await devorar("B", "ficcao"); await devorar("C", "Poesia"); await devorar("D", "");
    expect(await selos()).toEqual(["primeira-mordida"]);
    await devorar("E", "Terror");
    expect(await selos()).toContain("cardapio-variado");
  });

  it("sete dias seguidos, e um dia pulado recomeça a conta", async () => {
    const dia = (n: number) => db.exec(`insert into ganhos (user_id, tipo, chave, pontos) values ('${ANA}', 'dia', (private.hoje() - ${n})::text, 25)`);
    for (const n of [9, 8, 7, 5, 4, 3, 2, 1]) await dia(n);
    expect(await andamento("fome-de-todo-dia")).toEqual({ feito: 5, meta: 7 });
    await como(ANA, "select entrar_hoje()");
    expect(await andamento("fome-de-todo-dia")).toEqual({ feito: 6, meta: 7 });
    await dia(6);
    expect(await selos()).toEqual(["fome-de-todo-dia"]);
  });

  it("grifos, publicações, curtidas dos outros e primeiros passos", async () => {
    const l = await livro("Dom");
    await como(ANA, `insert into highlights (book_id, texto, cor, posicao) select '${l}', 'x', '#FFE066', '0:' || n || '-' || n + 1 from generate_series(1, 24) n`);
    expect(await selos()).toEqual([]);
    await como(ANA, `insert into highlights (book_id, texto, cor, posicao) values ('${l}', 'x', '#FFE066', '0:90-91')`);
    expect(await selos()).toEqual(["caneta-solta"]);
    await como(ANA, `update profiles set verificado_em = now() where id = '${ANA}'`);
    expect(await selos()).toEqual(["caneta-solta", "mesa-posta"]);
    await db.exec(`insert into auth.users select ('9999999' || n || '-0000-4000-8000-000000000000')::uuid, '{"nome":"Fã"}' from generate_series(1, 5) n`);
    const p = (await como<{ id: string }>(ANA, "insert into posts (texto) values ('oi') returning id")).rows[0].id;
    await como(ANA, `insert into curtidas (post_id) values ('${p}')`);
    for (const n of [1, 2, 3, 4]) await como(`9999999${n}-0000-4000-8000-000000000000`, `insert into curtidas (post_id) values ('${p}')`);
    expect(await andamento("caiu-no-gosto")).toEqual({ feito: 4, meta: 5 });
    await como("99999995-0000-4000-8000-000000000000", `insert into curtidas (post_id) values ('${p}')`);
    expect(await selos()).toEqual(["caiu-no-gosto", "caneta-solta", "mesa-posta"]);
  });

  it("eventos: só dentro das datas, e cada um com a sua ação", async () => {
    await db.exec(`insert into eventos (id, nome, como, acao, meta, de, ate) values
      ('ler-agora', 'A', 'a', 'ler', 1, private.hoje(), private.hoje()), ('ler-passou', 'B', 'b', 'ler', 1, private.hoje() - 3, private.hoje() - 1),
      ('dois-livros', 'C', 'c', 'devorar', 2, private.hoje() - 1, private.hoje() + 1), ('contar', 'D', 'd', 'publicar', 1, private.hoje(), private.hoje()),
      ('amanha', 'E', 'e', 'publicar', 1, private.hoje() + 1, private.hoje() + 2)`);
    const l = await livro("Dom");
    await como(ANA, `update books set posicao = '0:0' where id = '${l}'`);
    expect(await selos()).toEqual([]);
    await como(ANA, `update books set posicao = '0:90' where id = '${l}'`);
    expect((await selos()).filter((s) => s !== "coruja")).toEqual(["ler-agora"]); // de madrugada, a Coruja vem junto
    await como(ANA, "insert into posts (texto) values ('lendo Dom')");
    expect(await selos()).toContain("contar");
    await situacao(l, "devorado");
    expect(await andamento("dois-livros")).toEqual({ feito: 1, meta: 2 });
    await devorar("Outro");
    expect((await selos()).filter((s) => s !== "coruja")).toEqual(["contar", "dois-livros", "ler-agora", "primeira-mordida"]);
    expect((await como(ANA, "select selo from andamento_dos_selos() where selo in ('amanha', 'ler-agora')")).rows).toEqual([]);
  });

  it("todo mundo vê, ninguém escreve, e só a própria pessoa marca como visto", async () => {
    await devorar("Dom");
    expect((await como(BIA, "select selo, visto from selos")).rows).toEqual([{ selo: "primeira-mordida", visto: false }]);
    expect((await como(TESTE, "select selo from selos")).rows).toEqual([]);
    await expect(como(null, "select * from selos")).rejects.toThrow(/permission denied/);
    await expect(como(ANA, `insert into selos (user_id, selo) values ('${ANA}', 'boca-cheia')`)).rejects.toThrow(/permission denied/);
    await expect(como(ANA, "update selos set selo = 'boca-cheia'")).rejects.toThrow(/permission denied/);
    await expect(como(ANA, "delete from selos")).rejects.toThrow(/permission denied/);
    await expect(como(ANA, "update eventos set ate = '2099-01-01'")).rejects.toThrow(/permission denied/);
    expect((await como(BIA, "update selos set visto = true")).affectedRows).toBe(0);
    expect((await como(ANA, "update selos set visto = true")).affectedRows).toBe(1);
  });

  it("fundador só muda pelo painel e aparece nas publicações", async () => {
    await expect(como(ANA, "update membros set fundador = true")).rejects.toThrow(/permission denied/);
    await db.exec(`update membros set fundador = true where id = '${ANA}'`);
    await como(ANA, "insert into posts (texto) values ('oi')"); await como(BIA, "insert into posts (texto) values ('olá')");
    expect((await como(BIA, "select nome, fundador from feed() order by nome")).rows).toEqual([{ nome: "Ana", fundador: true }, { nome: "Bia", fundador: false }]);
    await como(ANA, `update profiles set bio = 'nova' where id = '${ANA}'`);
    expect((await como(BIA, "select bio, fundador from membros where fundador")).rows).toEqual([{ bio: "nova", fundador: true }]);
    await db.exec("update membros set fundador = false");
  });

  it("apagar a conta leva os selos", async () => {
    await devorar("Dom");
    await db.exec(`begin; delete from auth.users where id = '${ANA}'`);
    expect(await selos()).toEqual([]);
    await db.exec("rollback");
  });
});

import { describe, expect, it } from "vitest";
import { CATALOGO, NOTA_MINIMA } from "@/lib/dicas/catalogo";
import { escolherIndicacao, hojeEmSaoPaulo, nichosDe, normalizar, sorte } from "@/lib/dicas/escolha";
import { ondeConseguir } from "@/lib/dicas/onde";
import { tempoDeLeitura } from "@/lib/leitura/conta";

const livro = (titulo: string, genero = "", nota: number | null = null) => ({ titulo, genero, nota, status: "devorado" as const });

describe("recomendação", () => {
  it("catálogo sem repetição e com tudo preenchido", () => {
    expect(new Set(CATALOGO.map((c) => normalizar(c.titulo))).size).toBe(CATALOGO.length);
    for (const c of CATALOGO) for (const v of Object.values(c)) expect(String(v).trim()).not.toBe("");
    for (const c of CATALOGO) expect(c.resumo.length).toBeLessThan(230);
    expect(new Set(CATALOGO.map((c) => c.imagem)).size).toBe(CATALOGO.length);
    for (const c of CATALOGO) expect(nichosDe(c.genero)).toContain(c.genero);
  });
  it("nenhum livro com nota baixa", () => {
    for (const c of CATALOGO) expect(c.nota ?? 5, c.titulo).toBeGreaterThanOrEqual(NOTA_MINIMA);
  });
  it("domínio público baixa de graça; o resto vai para a loja oficial", () => {
    expect(ondeConseguir("dom casmurro", "Machado de Assis")).toEqual({ gratis: true, url: "https://www.gutenberg.org/ebooks/55752" });
    const duna = ondeConseguir("Duna", "Frank Herbert");
    expect(duna.gratis).toBe(false);
    expect(duna.url).toMatch(/^https:\/\/play\.google\.com\/store\/search\?q=Duna\+Frank\+Herbert&c=books/);
  });
  it("é a mesma o dia todo e varia entre dias", () => {
    const de = (dia: string) => escolherIndicacao(CATALOGO, [], [], dia).mordida!.indicacao.titulo;
    expect(de("2026-12-29")).toBe(de("2026-12-29"));
    expect(new Set(Array.from({ length: 30 }, (_, i) => de(`dia ${i}`))).size).toBeGreaterThan(12);
  });
  it("nunca repete o que está na estante ou já teve resposta, até acabar", () => {
    const respostas: { titulo: string; resposta: string }[] = [];
    const estante = [livro("dom casmurro"), livro("Sapiens")];
    for (let r; (r = escolherIndicacao(CATALOGO, estante, respostas, "x").mordida); ) respostas.unshift({ titulo: r.indicacao.titulo, resposta: "ja_li" });
    expect(respostas.length).toBe(CATALOGO.length - 2);
    expect(new Set(respostas.map((r) => r.titulo)).size).toBe(respostas.length);
    expect(respostas.some((r) => /Dom Casmurro|Sapiens/.test(r.titulo))).toBe(false);
  });
  it("não curti traz outra do mesmo assunto", () =>
    expect(escolherIndicacao(CATALOGO, [], [{ titulo: "1984", resposta: "nao_curti" }], "x").mordida!.indicacao.genero).toBe("Ficção científica"));
  it("só recomenda dos gêneros da estante, e abre para os outros quando acabam", () => {
    const de = (livros: ReturnType<typeof livro>[]) => new Set(Array.from({ length: 200 }, (_, i) => escolherIndicacao(CATALOGO, livros, [], `${i}`).mordida!.indicacao.genero));
    expect(de([livro("Outro", "Terror", 5)])).toEqual(new Set(["Terror"]));
    expect(de([livro("Outro", "Fantasia"), livro("Mais um", "poesia")])).toEqual(new Set(["Fantasia", "Poesia"]));
    expect(de([livro("Ruim", "Romance", 1)]).has("Romance")).toBe(false);
    const tudo = CATALOGO.filter((c) => c.genero === "Terror").map((c) => ({ titulo: c.titulo, resposta: "ja_li" }));
    const depois = escolherIndicacao(CATALOGO, [livro("Outro", "Terror")], tudo, "x").mordida!;
    expect(depois.indicacao.genero).not.toBe("Terror");
    expect(depois.motivo).toContain("fora dos seus gêneros");
  });
  it("entende o gênero escrito de vários jeitos", () => {
    expect(nichosDe("FICÇÃO CIENTÍFICA")).toEqual(["Ficção científica"]);
    expect(nichosDe("Não-ficção")).toEqual(["Não ficção"]);
    expect(nichosDe("Fiction / Romance / Historical")).toEqual(["Romance", "História", "Novela", "Contos", "Fábula"]);
    expect(nichosDe("Juvenile Fiction")[0]).toBe("Infantojuvenil");
    expect(nichosDe("Romance policial")).toEqual(["Policial", "Suspense", "Romance"]);
    expect(nichosDe("Culinária")).toEqual([]);
  });
  it("dia no fuso de São Paulo, sorte entre 0 e 1 e tempo de leitura", () => {
    expect(hojeEmSaoPaulo(new Date("2026-12-30T02:00:00Z"))).toBe("2026-12-29");
    expect(sorte("a")).toBeGreaterThanOrEqual(0); expect(sorte("a")).toBeLessThan(1);
    expect([tempoDeLeitura(10), tempoDeLeitura(256)]).toEqual(["13 min", "6 h"]);
  });
});

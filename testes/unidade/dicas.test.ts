import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/lib/dicas/catalogo";
import { escolherIndicacao, hojeEmSaoPaulo, normalizar, sorte } from "@/lib/dicas/escolha";
import { tempoDeLeitura } from "@/lib/leitura/conta";

const livro = (titulo: string, genero = "", nota: number | null = null) => ({ titulo, genero, nota, status: "devorado" as const });

describe("recomendação", () => {
  it("catálogo sem repetição e com tudo preenchido", () => {
    expect(new Set(CATALOGO.map((c) => normalizar(c.titulo))).size).toBe(CATALOGO.length);
    for (const c of CATALOGO) for (const v of Object.values(c)) expect(v.trim()).not.toBe("");
    for (const c of CATALOGO) expect(c.resumo.length).toBeLessThan(230);
  });
  it("é a mesma o dia todo e varia entre dias", () => {
    const de = (dia: string) => escolherIndicacao(CATALOGO, [], [], dia)!.indicacao.titulo;
    expect(de("2026-12-29")).toBe(de("2026-12-29"));
    expect(new Set(Array.from({ length: 30 }, (_, i) => de(`dia ${i}`))).size).toBeGreaterThan(12);
  });
  it("nunca repete o que está na estante ou já teve resposta, até acabar", () => {
    const respostas: { titulo: string; resposta: string }[] = [];
    const estante = [livro("dom casmurro"), livro("Sapiens")];
    for (let r; (r = escolherIndicacao(CATALOGO, estante, respostas, "x")); ) respostas.unshift({ titulo: r.indicacao.titulo, resposta: "ja_li" });
    expect(respostas.length).toBe(CATALOGO.length - 2);
    expect(new Set(respostas.map((r) => r.titulo)).size).toBe(respostas.length);
    expect(respostas.some((r) => /Dom Casmurro|Sapiens/.test(r.titulo))).toBe(false);
  });
  it("não curti traz outra do mesmo assunto", () =>
    expect(escolherIndicacao(CATALOGO, [], [{ titulo: "1984", resposta: "nao_curti" }], "x")!.indicacao.genero).toBe("Ficção científica"));
  it("puxa para o gênero de que a pessoa gosta", () => {
    const vezes = (livros: ReturnType<typeof livro>[]) => Array.from({ length: 60 }, (_, i) => escolherIndicacao(CATALOGO, livros, [], `${i}`)!.indicacao.genero).filter((g) => g === "Policial").length;
    expect(vezes([livro("Outro", "policial", 5)])).toBeGreaterThan(vezes([]) + 20);
  });
  it("dia no fuso de São Paulo, sorte entre 0 e 1 e tempo de leitura", () => {
    expect(hojeEmSaoPaulo(new Date("2026-12-30T02:00:00Z"))).toBe("2026-12-29");
    expect(sorte("a")).toBeGreaterThanOrEqual(0); expect(sorte("a")).toBeLessThan(1);
    expect([tempoDeLeitura(10), tempoDeLeitura(256)]).toEqual(["13 min", "6 h"]);
  });
});

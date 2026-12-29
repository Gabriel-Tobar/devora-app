import { describe, expect, it } from "vitest";
import { ELOS, emLivros, lerElo, lugares, XP } from "@/lib/elos";

describe("mordômetro", () => {
  it("começa no Bronze, com 100 XP até a Prata", () =>
    expect(lerElo(0)).toMatchObject({ elo: { nome: "Bronze" }, proximo: { nome: "Prata" }, dentro: 0, meta: 100, falta: 100, porcento: 0 }));
  it("muda de elo no ponto exato e a barra recomeça maior", () => {
    expect(lerElo(99).elo.nome).toBe("Bronze");
    expect(lerElo(100)).toMatchObject({ elo: { nome: "Prata" }, dentro: 0, meta: 200, falta: 200 });
    expect(lerElo(200)).toMatchObject({ elo: { nome: "Prata" }, porcento: 50 });
  });
  it("cada elo pede mais que o anterior", () => {
    const passos = ELOS.slice(1).map((e, i) => e.de - ELOS[i].de);
    expect(passos).toEqual([100, 200, 300, 400, 500]);
  });
  it("livro vale 50: o Bronze acaba com dois livros", () => {
    expect(XP).toEqual({ livro: 50, releitura: 50, dia: 25, post: 5 });
    expect(ELOS.slice(1).map((e) => emLivros(e.de))).toEqual(["2 livros", "6 livros", "12 livros", "20 livros", "30 livros"]);
    expect(emLivros(5)).toBe("1 livro");
  });
  it("quem empata divide o lugar, e o seguinte pula", () => expect(lugares([90, 50, 50, 10])).toEqual([1, 2, 2, 4]));
  it("no último elo não falta nada", () =>
    expect(lerElo(4200)).toMatchObject({ elo: { nome: "Devorador" }, proximo: undefined, falta: 0, porcento: 100 }));
  it("valor estranho vira Bronze", () => expect([lerElo(-5).total, lerElo(NaN).total]).toEqual([0, 0]));
});

import { describe, expect, it } from "vitest";
import { escreverTrecho, fraseEm, lerPosicao, lerTrecho, moverPalavra, paginaDoProgresso, posicaoValida, progressoDoLivro } from "@/lib/leitura/conta";

describe("progresso", () => {
  it("cada capítulo pesa pelo tamanho", () => {
    expect(progressoDoLivro([100, 300], 0, 0)).toBe(0);
    expect(progressoDoLivro([100, 300], 1, 0)).toBe(0.25);
    expect(progressoDoLivro([100, 300], 1, 0.5)).toBe(0.625);
    expect(progressoDoLivro([100, 300], 1, 9)).toBe(1);
    expect(progressoDoLivro([], 0, 0)).toBe(0);
  });
  it("vira página, sempre entre 1 e o total", () => expect([0, 0.5, 1].map((p) => paginaDoProgresso(p, 256))).toEqual([1, 129, 256]));
});

describe("posição e trecho", () => {
  it("lê e recusa", () => {
    expect([lerPosicao("3:120"), lerPosicao("7"), lerPosicao(null), lerPosicao("x")]).toEqual([[3, 120], [7, 0], [0, 0], [0, 0]]);
    expect(["3:120", "7", "", "a:1", "1:2:3"].map(posicaoValida)).toEqual([true, true, false, false, false]);
    expect(lerTrecho("2:5-9")).toEqual({ capitulo: 2, ini: 5, fim: 9 });
    expect([lerTrecho("2:9-5"), lerTrecho("2:5")]).toEqual([null, null]);
    expect(escreverTrecho({ capitulo: 2, ini: 5, fim: 9 })).toBe("2:5-9");
  });
  it("acha a frase", () => {
    const t = "Uma frase. Outra frase aqui. Fim.";
    expect(t.slice(...fraseEm(t, 14))).toBe("Outra frase aqui.");
    expect(fraseEm("Uma frase\nem duas linhas. Outra.", 2)).toEqual([0, 25]);
  });
  it("move uma palavra e para na ponta", () => {
    const p: [number, number][] = [[0, 3], [4, 9], [10, 12]];
    expect([moverPalavra(p, 3, "fim", 1), moverPalavra(p, 4, "ini", -1), moverPalavra(p, 0, "ini", -1), moverPalavra(p, 12, "fim", 1)]).toEqual([9, 0, 0, 12]);
  });
});

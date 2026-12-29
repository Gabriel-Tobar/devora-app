import { describe, expect, it } from "vitest";
import { cortarTrecho, haQuanto, plural, problemaNoPost, TRECHO_MAXIMO } from "@/lib/comunidade/regras";

describe("comunidade", () => {
  const agora = Date.parse("2026-12-29T15:00:00Z"), ha = (min: number) => haQuanto(new Date(agora - min * 60_000).toISOString(), agora);
  it("tempo curto e, depois de uma semana, a data", () => {
    expect([0, 5, 90, 60 * 50].map(ha)).toEqual(["agora", "5 min", "1 h", "2 d"]);
    expect(ha(1440 * 10)).toMatch(/^19 de dez$/);
    expect(ha(1440 * 400)).toContain("2025");
  });
  it("relógio adiantado não mostra tempo negativo", () => expect(ha(-3)).toBe("agora"));
  it("precisa de texto ou de grifo", () => {
    expect(problemaNoPost("  ", false)).toBeTruthy();
    expect(problemaNoPost("", true)).toBeNull();
    expect(problemaNoPost("a".repeat(501), false)).toMatch(/500/);
  });
  it("corta grifo longo sem quebrar palavra", () => {
    const t = cortarTrecho("palavra ".repeat(200));
    expect(t.length).toBeLessThanOrEqual(TRECHO_MAXIMO);
    expect(t).toMatch(/palavra…$/);
  });
  it("singular e plural", () => expect([plural(1, "resposta", "respostas"), plural(0, "resposta", "respostas")]).toEqual(["1 resposta", "0 respostas"]));
});

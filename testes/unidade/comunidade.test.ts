import { describe, expect, it } from "vitest";
import { arrobasEm, cortarTrecho, haQuanto, lerLink, linkCurto, marcando, plural, problemaNoPost, separar, simples, TRECHO_MAXIMO } from "@/lib/comunidade/regras";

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
  it("link: completa o endereço e recusa o que não é site", () => {
    expect(lerLink("devora.app/x")).toBe("https://devora.app/x");
    expect(lerLink(" http://site.com.br ")).toBe("http://site.com.br/");
    for (const ruim of ["", "oi", "javascript:alert(1)", "data:text/html,x", "https://a b.com", "https://eu:senha@site.com", "ftp://site.com", `https://site.com/${"a".repeat(600)}`]) expect(lerLink(ruim)).toBeNull();
    expect(linkCurto("https://www.site.com/livro/")).toBe("site.com/livro");
  });
  it("texto: só vira link o endereço e o @ de quem existe", () => {
    const t = "Oi @ana, veja https://site.com/a. E @ninguem? eu@ana.com";
    expect(arrobasEm(t)).toEqual(["ana", "ninguem"]);
    expect(separar(t, { ana: "id1" })).toEqual([
      { tipo: "texto", valor: "Oi " }, { tipo: "pessoa", valor: "@ana", destino: "id1" }, { tipo: "texto", valor: ", veja " },
      { tipo: "link", valor: "https://site.com/a", destino: "https://site.com/a" }, { tipo: "texto", valor: ". E @ninguem? eu@ana.com" }]);
    expect(separar("sem nada")).toEqual([{ tipo: "texto", valor: "sem nada" }]);
  });
  it("percebe o @ que está sendo escrito", () => {
    expect(marcando("Oi @Jo", 6)).toEqual({ de: 3, busca: "jo" });
    expect(marcando("@", 1)).toEqual({ de: 0, busca: "" });
    expect([marcando("Oi @jo tudo", 11), marcando("a@b", 3), marcando("Oi", 2)]).toEqual([null, null, null]);
  });
  it("busca ignora acento", () => expect(simples("José Conceição")).toBe("jose conceicao"));
  it("singular e plural", () => expect([plural(1, "resposta", "respostas"), plural(0, "resposta", "respostas")]).toEqual(["1 resposta", "0 respostas"]));
});

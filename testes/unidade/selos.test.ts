import { describe, expect, it } from "vitest";
import { FONTES } from "@/lib/dicas/fontes";
import { contraste, coresDe, NOITE, PADRAO } from "@/lib/leitor";
import { eventoDaVez, faseDoEvento, quandoE, seloDoEvento, SELOS } from "@/lib/selos";
import type { Evento } from "@/lib/supabase/tipos";

const evento = (id: string, de: string, ate: string, mais: Partial<Evento> = {}): Evento => ({ id, nome: id, como: "Leia.", acao: "ler", meta: 1, de, ate, icone: "sol", ...mais });
const virada = evento("virada", "2026-12-31", "2027-01-02");

describe("selos", () => {
  it("cada um tem id, nome e explicação próprios, e o de quem fundou não está na lista", () => {
    for (const campo of ["id", "nome", "como"] as const) expect(new Set(SELOS.map((s) => s[campo])).size).toBe(SELOS.length);
    expect(SELOS.filter((s) => /esfomead|fundador/i.test(`${s.id} ${s.nome} ${s.como}`))).toEqual([]);
  });
  it("evento: o primeiro e o último dia contam", () => {
    expect(["2026-12-30", "2026-12-31", "2027-01-02", "2027-01-03"].map((d) => faseDoEvento(virada, d))).toEqual(["depois", "agora", "agora", "passou"]);
    expect(quandoE(virada, "2026-12-29")).toBe("De 31 de dezembro a 2 de janeiro");
    expect(quandoE(virada, "2027-01-01")).toBe("Vai até 2 de janeiro");
    const umDia = evento("leitor", "2027-01-07", "2027-01-07");
    expect(["2027-01-06", "2027-01-07", "2027-01-08"].map((d) => quandoE(umDia, d))).toEqual(["Só em 7 de janeiro", "É hoje", "Foi em 7 de janeiro"]);
  });
  it("Hoje mostra o evento que vale ou começa em até três dias, até a pessoa ganhar", () => {
    const todos = [evento("verao", "2027-01-10", "2027-01-31"), virada];
    const ver = (dia: string, tenho: string[] = []) => eventoDaVez(todos, dia, tenho)?.id;
    expect([ver("2026-12-27"), ver("2026-12-28"), ver("2027-01-02"), ver("2027-01-03"), ver("2027-01-07")]).toEqual([undefined, "virada", "virada", undefined, "verao"]);
    expect(ver("2026-12-31", ["virada"])).toBeUndefined();
  });
  it("evento com desenho desconhecido usa a estrela", () => {
    expect(seloDoEvento(virada, "2027-01-01")).toMatchObject({ icone: "sol", tom: "evento" });
    expect(seloDoEvento(evento("x", "2027-01-01", "2027-01-01", { icone: "naoexiste" }), "2027-01-01").icone).toBe("estrela");
  });
});

describe("onde achar o livro", () => {
  it("só lugares autorizados, com o título na busca de quem aceita", () => {
    const casas = ["www.gutenberg.org", "pt.wikisource.org", "www.dominiopublico.gov.br", "books.scielo.org", "www.biblion.org.br", "play.google.com"];
    expect(FONTES.map((f) => new URL(f.url("")).host)).toEqual(casas);
    const links = FONTES.map((f) => new URL(f.url("Dom & Casmurro")));
    expect(links.map((u) => u.host)).toEqual(casas);
    expect(links.map((u) => u.searchParams.get("query") ?? u.searchParams.get("search") ?? u.searchParams.get("q"))).toEqual(["Dom & Casmurro l.pt", "Dom & Casmurro", null, "Dom & Casmurro", null, "Dom & Casmurro"]);
  });
});

describe("modo Noite", () => {
  it("troca as cores sem perder as da pessoa, e o texto continua fácil de ler", () => {
    expect(coresDe(PADRAO)).toEqual({ fundo: PADRAO.fundo, letra: PADRAO.letra });
    expect(coresDe({ ...PADRAO, noite: true })).toEqual(NOITE);
    expect(contraste(NOITE.fundo, NOITE.letra)).toBeGreaterThan(7);
  });
});

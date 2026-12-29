import { describe, expect, it } from "vitest";
import { contraste, lerPreferencias, PADRAO } from "@/lib/leitor";
import { aoMudarStatus, ehUuid, juntarEtiquetas, lerFixas, oQueFalta, problemaDoArquivo, rotuloDoLivro, textoFalta } from "@/lib/livros/regras";

const cheio = { titulo: "T", autor: "A", genero: "G", paginas: 10, capa_modelo: "laranja", capa_path: null };
const bytes = (s: string) => new TextEncoder().encode(s);

describe("validação do formulário", () => {
  it("libera com tudo preenchido", () => expect(oQueFalta(cheio, true)).toEqual([]));
  it("lista o que falta, na ordem da tela", () =>
    expect(textoFalta(oQueFalta({ ...cheio, titulo: " ", autor: "", genero: "", paginas: null, capa_modelo: null }, true)))
      .toBe("Falta: capa, título, autor, gênero, número de páginas."));
  it.each([0, -1, 1.5, NaN])("páginas %j não passa", (paginas) => expect(oQueFalta({ ...cheio, paginas }, true)).toEqual(["número de páginas"]));
  it("sem arquivo, páginas em branco é aceito", () => expect(oQueFalta({ ...cheio, paginas: null }, false)).toEqual([]));
  it("junta etiquetas sem repetir", () => expect(juntarEtiquetas(["Favorito", " "], ["favorito ", "Praia"])).toEqual(["Favorito", "Praia"]));
  it("pastas fixas: nome mudado, oculta e valor ruim", () => {
    expect(lerFixas({ todos: { nome: "Tudo", oculta: true } }).todos).toMatchObject({ nome: "Tudo", oculta: true });
    expect(lerFixas({ todos: { nome: 5, oculta: "sim" } }).todos).toMatchObject({ nome: "Todos os livros", oculta: false });
    expect(lerFixas(null)["quero-ler"].nome).toBe("Quero ler");
  });
});

describe("arquivo", () => {
  it("aceita EPUB e PDF verdadeiros", () => {
    expect(problemaDoArquivo("a.EPUB", 10, bytes("PK\x03\x04"))).toBeNull();
    expect(problemaDoArquivo("a.pdf", 10, bytes("%PDF-1.7"))).toBeNull();
  });
  it("recusa formato, tamanho, vazio e conteúdo falso", () => {
    expect(problemaDoArquivo("a.exe", 10, bytes("MZ"))).toMatch(/formato/);
    expect(problemaDoArquivo("a.pdf", 51 * 1024 * 1024, bytes("%PDF"))).toMatch(/50 MB/);
    expect(problemaDoArquivo("a.txt", 0, bytes(""))).toMatch(/vazio/);
    expect(problemaDoArquivo("a.epub", 10, bytes("<html>"))).toMatch(/danificado/);
  });
});

describe("status e progresso", () => {
  const l = { status: "fila", iniciado_em: null, progresso: 0, pagina_atual: 0 } as const;
  it("terminar leva a 100% e à última página", () =>
    expect(aoMudarStatus(l, "devorado", 256, "hoje")).toEqual({ iniciado_em: "hoje", concluido_em: "hoje", progresso: 100, pagina_atual: 256, relendo: false }));
  it("reler recomeça do zero", () =>
    expect(aoMudarStatus({ ...l, status: "devorado", progresso: 100, pagina_atual: 256, iniciado_em: "ontem" }, "devorando", 256, "hoje"))
      .toEqual({ concluido_em: null, progresso: 0, pagina_atual: 0, posicao: null, iniciado_em: "hoje" }));
  it("mesmo status não mexe em nada", () => expect(aoMudarStatus(l, "fila", 1, "hoje")).toEqual({}));
  it("rótulo", () => {
    expect(rotuloDoLivro({ status: "devorando", progresso: 32.8 })).toBe("33% lido");
    expect(rotuloDoLivro({ status: "devorado", progresso: 100 })).toBe("Devorado");
  });
  it("ehUuid", () => expect([ehUuid("todos"), ehUuid(crypto.randomUUID())]).toEqual([false, true]));
});

describe("ajustes do leitor", () => {
  it("valor ruim volta ao padrão", () => {
    expect(lerPreferencias(null)).toEqual(PADRAO);
    expect(lerPreferencias({ tamanho: 999, fundo: "red;x", letra: "#ffffff", noite: "sim" })).toEqual({ tamanho: 40, fundo: PADRAO.fundo, letra: "#FFFFFF", noite: false });
  });
  it("contraste", () => expect(Math.round(contraste("#000000", "#FFFFFF"))).toBe(21));
});

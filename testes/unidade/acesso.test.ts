import { describe, expect, it } from "vitest";
import { limitar } from "@/componentes/Barra";
import { corDaCapa } from "@/componentes/Capa";
import { caminhoInterno, mensagemDeCadastro, mensagemDeLogin, validarNovaConta, validarNovaSenha } from "@/lib/acesso";

describe("caminhoInterno", () => {
  it("aceita caminho do próprio app", () => expect(caminhoInterno("/nova-senha")).toBe("/nova-senha"));
  it.each([null, "", "https://mal.com", "//mal.com", "/\\mal.com", "/\t/mal.com", "nova-senha"])(
    "recusa %j", (v) => expect(caminhoInterno(v)).toBe("/"));
});

describe("senha e login", () => {
  it("confere tamanho e repetição", () => {
    expect(validarNovaSenha("1234567", "1234567")).toMatch(/8 caracteres/);
    expect(validarNovaSenha("12345678", "12345679")).toMatch(/não são iguais/);
    expect(validarNovaSenha("12345678", "12345678")).toBeNull();
  });
  it("não revela se o e-mail existe", () =>
    expect(mensagemDeLogin({ code: "invalid_credentials", status: 400 })).toBe("E-mail ou senha incorretos."));
});

describe("criar conta", () => {
  const boa = { nome: "Ana", email: "ana@exemplo.com", senha: "12345678", repetida: "12345678" };
  it("aceita os quatro campos certos", () => expect(validarNovaConta(boa)).toBeNull());
  it("aponta o que falta", () => {
    expect(validarNovaConta({ ...boa, nome: "" })).toMatch(/nome/);
    expect(validarNovaConta({ ...boa, email: "ana@" })).toMatch(/e-mail/);
    expect(validarNovaConta({ ...boa, repetida: "outra" })).toMatch(/não são iguais/);
  });
  it("e-mail repetido leva ao login", () => expect(mensagemDeCadastro({ code: "user_already_exists" })).toMatch(/já tem conta/));
});

describe("progresso e cor da capa", () => {
  it("mantém entre 0 e 100", () => expect([-5, 33, 140, NaN].map(limitar)).toEqual([0, 33, 100, 0]));
  it("fila é cinza, devorando sobe e devorado é todo colorido", () => {
    expect(corDaCapa("fila", 40)).toBe(0);
    expect(corDaCapa("devorando", 33)).toBe(33);
    expect(corDaCapa("devorado", 80)).toBe(100);
  });
});

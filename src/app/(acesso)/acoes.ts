"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { mensagemDeCadastro, mensagemDeLogin, validarNovaConta, validarNovaSenha } from "@/lib/acesso";
import { criarCliente } from "@/lib/supabase/servidor";

export type Estado = { erro?: string; ok?: string; email?: string; nome?: string };

const texto = (dados: FormData, nome: string) => String(dados.get(nome) ?? "");

export async function entrar(_: Estado, dados: FormData): Promise<Estado> {
  const email = texto(dados, "email").trim();
  const password = texto(dados, "senha");
  if (!email || !password) return { erro: "Preencha e-mail e senha.", email };

  const supabase = await criarCliente();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { erro: mensagemDeLogin(error), email };
  redirect("/");
}

/** O Supabase só aceita endereços liberados no painel, então o Host não é confiado às cegas. */
async function enderecoDoApp() {
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
}

export async function criarConta(_: Estado, dados: FormData): Promise<Estado> {
  const nome = texto(dados, "nome").trim(), email = texto(dados, "email").trim(), password = texto(dados, "senha");
  const erro = validarNovaConta({ nome, email, senha: password, repetida: texto(dados, "repetida") });
  if (erro) return { erro, nome, email };

  const supabase = await criarCliente();
  const { data, error } = await supabase.auth.signUp({
    email, password, options: { data: { nome }, emailRedirectTo: `${await enderecoDoApp()}/auth/confirm` },
  });
  if (error) {
    console.error("Falha ao criar conta:", error.code, error.status);
    return { erro: mensagemDeCadastro(error), nome, email };
  }
  if (data.session) redirect("/");
  // Só acontece com "Confirm email" ligado no Supabase.
  return { ok: "Falta um passo: abra o link que enviamos para o seu e-mail, neste mesmo navegador.", nome, email };
}

export async function pedirNovaSenha(_: Estado, dados: FormData): Promise<Estado> {
  const email = texto(dados, "email").trim();
  if (!email) return { erro: "Preencha o e-mail." };

  const supabase = await criarCliente();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await enderecoDoApp()}/auth/confirm?next=/nova-senha`,
  });
  if (error) {
    console.error("Falha ao pedir nova senha:", error.code, error.status);
    return { erro: "Não deu para enviar o e-mail agora. Tente mais tarde.", email };
  }
  return { ok: "Se este e-mail tiver conta, o link chega em instantes. Abra neste mesmo navegador.", email };
}

export async function salvarNovaSenha(_: Estado, dados: FormData): Promise<Estado> {
  const senha = texto(dados, "senha");
  const erro = validarNovaSenha(senha, texto(dados, "repetida"));
  if (erro) return { erro };

  const supabase = await criarCliente();
  const { error } = await supabase.auth.updateUser({ password: senha });
  if (error?.code === "same_password") return { erro: "Escolha uma senha diferente da atual." };
  if (error?.code === "weak_password") return { erro: "Essa senha é fraca. Tente outra mais longa." };
  if (error) return { erro: "Não deu para salvar. Peça um novo link e tente de novo." };
  redirect("/");
}

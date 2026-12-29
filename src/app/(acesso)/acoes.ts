"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { mensagemDeLogin, validarNovaSenha } from "@/lib/acesso";
import { criarCliente } from "@/lib/supabase/servidor";

export type Estado = { erro?: string; ok?: string; email?: string };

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

export async function pedirNovaSenha(_: Estado, dados: FormData): Promise<Estado> {
  const email = texto(dados, "email").trim();
  if (!email) return { erro: "Preencha o e-mail." };

  // O Supabase só aceita endereços liberados no painel, então o Host não é confiado às cegas.
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const protocolo = h.get("x-forwarded-proto") ?? "http";
  const supabase = await criarCliente();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${protocolo}://${host}/auth/confirm?next=/nova-senha`,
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

// Regras puras do acesso, separadas para dar para testar.

/** Só aceita caminho interno, para o link do e-mail não levar a outro site. */
export function caminhoInterno(valor: string | null, padrao = "/") {
  if (!valor || !/^\/(?![/\\])/.test(valor) || /[\\\x00-\x1f]/.test(valor)) return padrao;
  return valor;
}

export const SENHA_MINIMA = 8;

export function validarNovaSenha(senha: string, repetida: string) {
  if (senha.length < SENHA_MINIMA) return `Use pelo menos ${SENHA_MINIMA} caracteres.`;
  if (senha !== repetida) return "As duas senhas não são iguais.";
  return null;
}

export function validarNovaConta(c: { nome: string; email: string; senha: string; repetida: string }) {
  if (!c.nome) return "Falta: nome.";
  if (c.nome.length > 120) return "Use até 120 caracteres no nome.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) return "Confira o e-mail.";
  return validarNovaSenha(c.senha, c.repetida);
}

export function mensagemDeCadastro(erro: { status?: number; code?: string }) {
  if (erro.code === "user_already_exists" || erro.code === "email_exists") return "Este e-mail já tem conta. Entre ou use Esqueci a senha.";
  if (erro.code === "weak_password") return "Essa senha é fraca. Tente outra mais longa.";
  if (erro.code === "email_address_invalid" || erro.code === "validation_failed") return "Confira o e-mail.";
  if (erro.code === "signup_disabled") return "O cadastro está fechado no momento.";
  if (erro.status === 429) return "Muitos cadastros agora. Espere um pouco e tente de novo.";
  return "Não deu para criar a conta agora. Tente de novo em instantes.";
}

export function mensagemDeLogin(erro: { status?: number; code?: string }) {
  if (erro.code === "invalid_credentials") return "E-mail ou senha incorretos.";
  if (erro.code === "email_not_confirmed") return "Confirme seu e-mail pelo link que enviamos e tente de novo.";
  if (erro.status === 429) return "Muitas tentativas. Espere um pouco e tente de novo.";
  return "Não deu para entrar agora. Tente de novo em instantes.";
}

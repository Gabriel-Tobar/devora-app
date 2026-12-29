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

export function mensagemDeLogin(erro: { status?: number; code?: string }) {
  if (erro.code === "invalid_credentials") return "E-mail ou senha incorretos.";
  if (erro.status === 429) return "Muitas tentativas. Espere um pouco e tente de novo.";
  return "Não deu para entrar agora. Tente de novo em instantes.";
}

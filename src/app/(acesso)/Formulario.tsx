"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Botao } from "@/componentes/Botao";
import { Campo } from "@/componentes/Campo";
import { CampoSenha } from "@/componentes/CampoSenha";
import { SENHA_MINIMA } from "@/lib/acesso";
import { criarConta, entrar, pedirNovaSenha, salvarNovaSenha, type Estado } from "./acoes";

function Aviso({ erro, ok }: Estado) {
  // Os dois avisos ficam no texto escuro: a paleta não tem vermelho nem verde.
  return (
    <>
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {ok && <p className="aviso" role="status">{ok}</p>}
    </>
  );
}

const LerTermos = () => <Link href="/termos" className="link">Ler termos do site</Link>;

export function FormLogin({ avisoInicial }: { avisoInicial?: string }) {
  const [estado, acao, enviando] = useActionState(entrar, { erro: avisoInicial });
  return (
    <form action={acao} className="pilha">
      <Campo rotulo="E-mail" name="email" type="email" autoComplete="username" placeholder="voce@exemplo.com"
        defaultValue={estado.email} required />
      <CampoSenha rotulo="Senha" name="senha" autoComplete="current-password" required />
      <Aviso {...estado} />
      <Botao variante="principal" largo type="submit" disabled={enviando}>{enviando ? "Entrando" : "Entrar"}</Botao>
      <Botao href="/criar-conta" variante="contorno" largo>Criar conta</Botao>
      <Botao href="/esqueci-senha" variante="texto">Esqueci minha senha</Botao>
      <p className="secundario acesso-nota"><LerTermos /></p>
    </form>
  );
}

export function FormCriarConta() {
  const [estado, acao, enviando] = useActionState(criarConta, {});
  return (
    <form action={acao} className="pilha">
      <Campo rotulo="Nome" name="nome" autoComplete="name" placeholder="Como você quer aparecer" maxLength={120} defaultValue={estado.nome} required />
      <Campo rotulo="E-mail" name="email" type="email" autoComplete="username" placeholder="voce@exemplo.com" defaultValue={estado.email} required />
      <CampoSenha rotulo="Senha" name="senha" autoComplete="new-password" minLength={SENHA_MINIMA} placeholder={`Pelo menos ${SENHA_MINIMA} caracteres`} required />
      <Aviso {...estado} />
      <Botao variante="principal" largo type="submit" disabled={enviando}>{enviando ? "Criando" : "Criar conta"}</Botao>
      <p className="secundario acesso-nota">Você já entra na comunidade: nome, foto e bio aparecem para quem tem conta. E-mail, estante e arquivos são só seus.</p>
      <p className="secundario acesso-nota">Ao criar a conta, você concorda com os termos. <LerTermos /></p>
      <Botao href="/login" variante="texto">Já tenho conta</Botao>
    </form>
  );
}

export function FormEsqueci() {
  const [estado, acao, enviando] = useActionState(pedirNovaSenha, {});
  return (
    <form action={acao} className="pilha">
      <p>Informe seu e-mail e enviamos um link para criar outra senha.</p>
      <Campo rotulo="E-mail" name="email" type="email" autoComplete="username" placeholder="voce@exemplo.com"
        defaultValue={estado.email} required />
      <Aviso {...estado} />
      <Botao variante="principal" largo type="submit" disabled={enviando}>{enviando ? "Enviando" : "Enviar link"}</Botao>
      <Botao href="/login" variante="texto">Voltar</Botao>
    </form>
  );
}

export function FormNovaSenha() {
  const [estado, acao, enviando] = useActionState(salvarNovaSenha, {});
  return (
    <form action={acao} className="pilha">
      <Campo rotulo="Nova senha" name="senha" type="password" autoComplete="new-password" minLength={SENHA_MINIMA} required />
      <Campo rotulo="Repita a senha" name="repetida" type="password" autoComplete="new-password" minLength={SENHA_MINIMA} required />
      <Aviso {...estado} />
      <Botao variante="principal" largo type="submit" disabled={enviando}>{enviando ? "Salvando" : "Salvar senha"}</Botao>
    </form>
  );
}

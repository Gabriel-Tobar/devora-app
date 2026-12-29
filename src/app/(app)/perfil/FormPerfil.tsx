"use client";

import { useActionState } from "react";
import { Botao } from "@/componentes/Botao";
import { AreaTexto, Campo } from "@/componentes/Campo";
import { BIO_MAXIMA } from "@/lib/comunidade/regras";
import { salvarPerfil } from "./acoes";

export function FormPerfil({ nome, bio, email }: { nome: string; bio: string; email: string }) {
  const [estado, acao, enviando] = useActionState(salvarPerfil, {});
  return (
    <form action={acao} className="pilha">
      <Campo key={nome} rotulo="Nome" name="nome" autoComplete="name" defaultValue={nome} maxLength={120} required />
      <AreaTexto key={`bio-${bio}`} rotulo="Bio" name="bio" defaultValue={bio} maxLength={BIO_MAXIMA} placeholder="O que você gosta de ler? O que está devorando agora?" />
      <Campo rotulo="E-mail" type="email" value={email} readOnly />
      {estado.erro && <p className="aviso" role="alert">{estado.erro}</p>}
      {estado.ok && <p className="aviso" role="status">{estado.ok}</p>}
      <Botao largo type="submit" disabled={enviando}>{enviando ? "Salvando" : "Salvar"}</Botao>
    </form>
  );
}

"use client";

import { useActionState } from "react";
import { Botao } from "@/componentes/Botao";
import { Campo } from "@/componentes/Campo";
import { salvarPerfil } from "./acoes";

export function FormPerfil({ nome, email }: { nome: string; email: string }) {
  const [estado, acao, enviando] = useActionState(salvarPerfil, {});
  return (
    <form action={acao} className="pilha">
      <Campo key={nome} rotulo="Nome" name="nome" autoComplete="name" defaultValue={nome} maxLength={120} required />
      <Campo rotulo="E-mail" type="email" value={email} readOnly />
      {estado.erro && <p className="aviso" role="alert">{estado.erro}</p>}
      {estado.ok && <p className="aviso" role="status">{estado.ok}</p>}
      <Botao largo type="submit" disabled={enviando}>{enviando ? "Salvando" : "Salvar"}</Botao>
    </form>
  );
}

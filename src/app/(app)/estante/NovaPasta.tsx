"use client";

import { useActionState, useState } from "react";
import { Botao } from "@/componentes/Botao";
import { Campo } from "@/componentes/Campo";
import { criarPasta } from "../livros-acoes";

export function NovaPasta({ aberta: inicial }: { aberta: boolean }) {
  const [aberta, setAberta] = useState(inicial);
  const [estado, acao, enviando] = useActionState(criarPasta, {});
  return (
    <>
      <header className="topo">
        <h1>Estante</h1>
        {!aberta && <Botao onClick={() => setAberta(true)}>Nova pasta</Botao>}
      </header>
      {aberta && (
        <form action={acao} className="cartao pilha">
          <Campo rotulo="Nome da pasta" name="nome" placeholder="Ex.: Fantasia" maxLength={80} required autoFocus />
          {estado.erro && <p className="aviso" role="alert">{estado.erro}</p>}
          <div className="linha">
            <Botao type="submit" disabled={enviando}>{enviando ? "Criando" : "Criar e abrir"}</Botao>
            <Botao variante="texto" onClick={() => setAberta(false)}>Cancelar</Botao>
          </div>
        </form>
      )}
    </>
  );
}

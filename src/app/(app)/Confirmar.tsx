"use client";

import { useState, useTransition } from "react";
import { Botao } from "@/componentes/Botao";
import type { Resposta } from "./livros-acoes";

/** Botão que pede confirmação na própria tela antes de apagar. */
export function Confirmar({ botao, pergunta, acao, verbo = ["Apagar", "Apagando"], rotulo }: { botao: string; pergunta: string; acao: () => Promise<Resposta>; verbo?: [string, string]; rotulo?: string }) {
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState<string>();
  const [ocupado, iniciar] = useTransition();
  if (!aberto) return <Botao variante="texto" aria-label={rotulo} onClick={() => setAberto(true)}>{botao}</Botao>;
  return (
    <div className="cartao pilha" role="alertdialog" aria-label={pergunta}>
      <p>{pergunta}</p>
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <div className="linha">
        <Botao disabled={ocupado} onClick={() => iniciar(async () => setErro((await acao())?.erro))}>{verbo[ocupado ? 1 : 0]}</Botao>
        <Botao variante="contorno" autoFocus onClick={() => setAberto(false)}>Cancelar</Botao>
      </div>
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { Botao } from "@/componentes/Botao";
import { Capa } from "@/componentes/Capa";
import type { Indicacao } from "@/lib/dicas/catalogo";
import { responderIndicacao } from "./livros-acoes";

export function ProximaMordida({ indicacao: i, motivo }: { indicacao: Indicacao; motivo: string }) {
  const [erro, setErro] = useState<string>();
  const [ocupado, iniciar] = useTransition();
  const responder = (r: "quero" | "ja_li" | "nao_curti") => iniciar(async () => setErro((await responderIndicacao(i.titulo, r)).erro));
  return (
    <article className="cartao mordida" aria-busy={ocupado}>
      <Capa titulo={i.titulo} autor={i.autor} modelo={i.capa} />
      <div className="mordida-texto">
        <p className="secundario">{motivo}</p>
        <h3>{i.titulo}</h3>
        <p>{i.autor}</p>
        <ul className="etiquetas"><li>{i.genero}</li><li>{i.tema}</li></ul>
      </div>
      <p className="mordida-resumo">{i.resumo}</p>
      {erro && <p className="aviso mordida-resumo" role="alert">{erro}</p>}
      <div className="linha mordida-botoes">
        <Botao disabled={ocupado} onClick={() => responder("quero")}>Quero ler</Botao>
        <Botao variante="contorno" disabled={ocupado} onClick={() => responder("ja_li")}>Já li</Botao>
        <Botao variante="texto" disabled={ocupado} onClick={() => responder("nao_curti")}>Não curti</Botao>
      </div>
    </article>
  );
}

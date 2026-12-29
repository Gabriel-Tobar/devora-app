"use client";

import { useState } from "react";
import { Botao } from "@/componentes/Botao";
import { Campo } from "@/componentes/Campo";
import { ETIQUETAS_PRONTAS, juntarEtiquetas } from "@/lib/livros/regras";

type Props = { escolhidas: string[]; salvas: string[]; aoMudar: (e: string[]) => void };

/** Etiquetas prontas e as já usadas: é só tocar. Criar outra continua possível. */
export function Etiquetas({ escolhidas, salvas, aoMudar }: Props) {
  const [nova, setNova] = useState("");
  const [criadas, setCriadas] = useState(escolhidas);
  const opcoes = juntarEtiquetas(ETIQUETAS_PRONTAS, salvas, criadas);

  function criar() {
    const limpa = nova.trim();
    if (!limpa) return;
    const [igual] = juntarEtiquetas(opcoes.filter((o) => juntarEtiquetas([o, limpa]).length === 1), [limpa]);
    setCriadas([...criadas, igual]);
    aoMudar(juntarEtiquetas(escolhidas, [igual]).slice(0, 20));
    setNova("");
  }

  return (
    <div className="pilha etiquetas-campo" role="group" aria-label="Etiquetas">
      <span className="campo-rotulo">Etiquetas (opcional)</span>
      <div className="etiquetas-opcoes">
        {opcoes.map((e) => {
          const ativa = escolhidas.includes(e);
          return <Botao key={e} variante="neutro" aria-pressed={ativa} onClick={() => aoMudar(ativa ? escolhidas.filter((x) => x !== e) : [...escolhidas, e].slice(0, 20))}>{e}</Botao>;
        })}
      </div>
      <div className="linha linha-baixo">
        <Campo rotulo="Outra etiqueta" value={nova} maxLength={40} onChange={(e) => setNova(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); criar(); } }} />
        <Botao variante="contorno" disabled={!nova.trim()} onClick={criar}>Criar</Botao>
      </div>
    </div>
  );
}

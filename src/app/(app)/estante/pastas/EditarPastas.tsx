"use client";

import { useState, useTransition } from "react";
import { Botao } from "@/componentes/Botao";
import { Campo } from "@/componentes/Campo";
import { Confirmar } from "../../Confirmar";
import { apagarPasta, apagarTodasAsPastas, renomearPasta, trazerPastasFixas, type Resposta } from "../../livros-acoes";

function Linha({ id, nome }: { id: string; nome: string }) {
  const [novo, setNovo] = useState(nome);
  const [aviso, setAviso] = useState<Resposta>({});
  const [ocupado, iniciar] = useTransition();
  return (
    <li className="cartao pilha">
      <form className="linha linha-baixo" onSubmit={(e) => { e.preventDefault(); iniciar(async () => setAviso(await renomearPasta(id, novo))); }}>
        <Campo rotulo="Nome da pasta" value={novo} maxLength={80} required onChange={(e) => { setNovo(e.target.value); setAviso({}); }} />
        <Botao type="submit" aria-label={`Salvar nome de ${nome}`} disabled={ocupado || !novo.trim() || novo.trim() === nome}>{ocupado ? "Salvando" : "Salvar"}</Botao>
      </form>
      {aviso.erro && <p className="aviso" role="alert">{aviso.erro}</p>}
      {aviso.ok && <p className="aviso" role="status">{aviso.ok}</p>}
      <Confirmar botao={`Apagar ${nome}`} pergunta={`Apagar a pasta ${nome}? Os livros continuam na estante.`} acao={apagarPasta.bind(null, id, false)} />
    </li>
  );
}

export function EditarPastas({ pastas, faltamFixas }: { pastas: { id: string; nome: string }[]; faltamFixas: boolean }) {
  const [ocupado, iniciar] = useTransition();
  const [erro, setErro] = useState<string>();
  return (
    <>
      {pastas.length ? (
        <ul className="pilha">{pastas.map((p) => <Linha key={p.id} {...p} />)}</ul>
      ) : <p className="cartao secundario">Nenhuma pasta. Seus livros continuam na estante.</p>}
      {faltamFixas && (
        <div className="cartao pilha">
          <p>Você apagou uma pasta que já vinha no Devora.</p>
          {erro && <p className="aviso" role="alert">{erro}</p>}
          <div><Botao variante="contorno" disabled={ocupado} onClick={() => iniciar(async () => setErro((await trazerPastasFixas()).erro))}>Trazer de volta</Botao></div>
        </div>
      )}
      {pastas.length > 0 && <Confirmar botao="Apagar todas as pastas" pergunta="Apagar todas as pastas? Os livros continuam na estante." acao={apagarTodasAsPastas} />}
    </>
  );
}

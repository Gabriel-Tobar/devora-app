"use client";

import { useId, useLayoutEffect, useRef } from "react";
import { Botao } from "./Botao";
import { Icone } from "./Icones";

/** Janela sobre a tela: no celular sobe do rodapé, no resto fica no meio. Fecha no X, no Esc ou tocando fora. */
export function Janela({ titulo, aoFechar, children, className = "" }: { titulo: string; aoFechar: () => void; children: React.ReactNode; className?: string }) {
  const id = useId();
  const caixa = useRef<HTMLDialogElement>(null);
  // Layout effect: ao sair, fecha antes de sumir da página, e o foco volta para o botão que abriu.
  useLayoutEffect(() => {
    const d = caixa.current!;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog ref={caixa} className={`janela ${className}`.trim()} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); aoFechar(); }}
      onClick={(e) => { if (e.target === e.currentTarget) aoFechar(); }}>
      <div className="janela-dentro">
        <header className="topo">
          <h2 id={id}>{titulo}</h2>
          <Botao variante="icone" aria-label="Fechar" onClick={aoFechar}><Icone nome="fechar" /></Botao>
        </header>
        {children}
      </div>
    </dialog>
  );
}

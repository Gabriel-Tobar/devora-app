"use client";

import { useEffect, useId, useRef, useState } from "react";

type Props = { rotulo: string; valor: string; opcoes: (readonly [valor: string, nome: string])[]; aoMudar: (valor: string) => void };

/** Lista de escolha com o visual do Devora, no lugar da lista do navegador. */
export function Selecao({ rotulo, valor, opcoes, aoMudar }: Props) {
  const id = useId();
  const caixa = useRef<HTMLDivElement>(null);
  const [aberta, setAberta] = useState(false);
  const [foco, setFoco] = useState(0);
  const atual = Math.max(0, opcoes.findIndex(([v]) => v === valor));

  useEffect(() => {
    if (!aberta) return;
    caixa.current?.querySelector(".opcao-foco")?.scrollIntoView({ block: "nearest" });
  }, [aberta, foco]);

  const abrir = () => { setFoco(atual); setAberta(true); };
  const escolher = (i: number) => { aoMudar(opcoes[i][0]); setAberta(false); };

  function tecla(e: React.KeyboardEvent) {
    const ir = { ArrowDown: foco + 1, ArrowUp: foco - 1, Home: 0, End: opcoes.length - 1 }[e.key];
    if (!aberta) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); abrir(); }
      return;
    }
    if (ir !== undefined) { e.preventDefault(); setFoco(Math.min(opcoes.length - 1, Math.max(0, ir))); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); escolher(foco); }
    else if (e.key === "Escape") { e.preventDefault(); setAberta(false); }
  }

  return (
    <div className="campo selecao" ref={caixa} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setAberta(false); }}>
      <span id={`${id}-r`} className="campo-rotulo">{rotulo}</span>
      <button type="button" role="combobox" className="selecao-botao" aria-labelledby={`${id}-r`} aria-haspopup="listbox" aria-expanded={aberta}
        aria-controls={`${id}-l`} aria-activedescendant={aberta ? `${id}-${foco}` : undefined}
        onClick={() => (aberta ? setAberta(false) : abrir())} onKeyDown={tecla}>
        <span>{opcoes[atual]?.[1]}</span>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9.5l6 6 6-6" /></svg>
      </button>
      {aberta && (
        <ul id={`${id}-l`} role="listbox" aria-labelledby={`${id}-r`} className="opcoes" tabIndex={-1}>
          {opcoes.map(([v, nome], i) => (
            <li key={v} id={`${id}-${i}`} role="option" aria-selected={v === valor} className={i === foco ? "opcao-foco" : undefined}
              onPointerMove={() => setFoco(i)} onPointerDown={(e) => e.preventDefault()} onClick={() => escolher(i)}>{nome}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

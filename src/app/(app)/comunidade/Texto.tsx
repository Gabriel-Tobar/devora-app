"use client";

import { useId, useState } from "react";
import { flushSync } from "react-dom";
import { Avatar } from "@/componentes/Avatar";
import { marcando, simples, TEXTO_MAXIMO } from "@/lib/comunidade/regras";
import { useComunidade } from "./Contexto";

type Props = { rotulo: string; dica: string; linhas: number; valor: string; ocupado: boolean; aoMudar: (v: string) => void; area: React.RefObject<HTMLTextAreaElement | null> };

/** Área de texto que sugere pessoas quando se digita @. */
export function Texto({ rotulo, dica, linhas, valor, ocupado, aoMudar, area }: Props) {
  const id = useId();
  const { pessoas } = useComunidade();
  const [cursor, setCursor] = useState<number | null>(null);
  const [foco, setFoco] = useState(0);
  const [recusado, setRecusado] = useState<number | null>(null); // Esc fecha até apagar esse @
  const m = cursor === null ? null : marcando(valor, cursor);
  const achadas = m && recusado !== m.de ? pessoas.filter((p) => p.arroba.startsWith(m.busca) || simples(p.nome).split(/\s+/).some((n) => n.startsWith(m.busca))).slice(0, 5) : [];
  const atual = Math.min(foco, achadas.length - 1);

  const marcar = (i: number) => {
    const antes = `${valor.slice(0, m!.de)}@${achadas[i].arroba} `, depois = valor.slice(cursor!).replace(/^ /, "");
    if (antes.length + depois.length > TEXTO_MAXIMO) return;
    // O cursor vai para o lugar na hora: depois, ele pularia a letra de quem já está digitando.
    flushSync(() => { aoMudar(antes + depois); setCursor(null); });
    area.current?.focus(); area.current?.setSelectionRange(antes.length, antes.length);
  };
  const tecla = (e: React.KeyboardEvent) => {
    if (!achadas.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setFoco((atual + (e.key === "ArrowDown" ? 1 : achadas.length - 1)) % achadas.length); }
    else if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); marcar(atual); }
    else if (e.key === "Escape") { e.preventDefault(); setRecusado(m!.de); }
  };
  const olhar = (e: React.SyntheticEvent<HTMLTextAreaElement>) => {
    const { selectionStart: s, selectionEnd: f } = e.currentTarget;
    setCursor(s === f ? s : null);
  };

  return (
    <div className="marcar">
      <textarea ref={area} aria-label={rotulo} rows={linhas} maxLength={TEXTO_MAXIMO} value={valor} disabled={ocupado} placeholder={dica}
        aria-autocomplete="list" aria-controls={achadas.length ? id : undefined} aria-activedescendant={achadas.length ? `${id}-${atual}` : undefined}
        onChange={(e) => { aoMudar(e.target.value); setFoco(0); if (recusado !== null && e.target.value[recusado] !== "@") setRecusado(null); }}
        onSelect={olhar} onFocus={olhar} onKeyDown={tecla} onBlur={() => setCursor(null)} />
      {achadas.length > 0 && (
        <ul id={id} role="listbox" aria-label="Pessoas para marcar" className="opcoes">
          {achadas.map((p, i) => (
            <li key={p.id} id={`${id}-${i}`} role="option" aria-selected={i === atual} className={i === atual ? "opcao-pessoa opcao-foco" : "opcao-pessoa"}
              onPointerDown={(e) => e.preventDefault()} onPointerMove={() => setFoco(i)} onClick={() => marcar(i)}>
              <Avatar nome={p.nome} foto={p.foto} tamanho={32} /><span><strong>{p.nome}</strong><span className="secundario">@{p.arroba}</span></span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

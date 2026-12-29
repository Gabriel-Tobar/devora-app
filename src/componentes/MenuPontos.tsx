"use client";

import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icone, type NomeIcone } from "./Icones";

export type ItemDeMenu = { nome: string; icone: NomeIcone } & ({ href: string } | { aoEscolher: () => void });

/** Três pontos que abrem uma lista de ações. Com mouse, aparecem ao passar por cima; no toque, ficam sempre à mostra. */
export function MenuPontos({ rotulo, itens, className = "" }: { rotulo: string; itens: ItemDeMenu[]; className?: string }) {
  const id = useId();
  const botao = useRef<HTMLButtonElement>(null), lista = useRef<HTMLUListElement>(null);
  const [aberto, setAberto] = useState(false);

  // A lista fica solta na página, para nenhum cartão cortar. Abre para baixo ou, sem espaço, para cima.
  useLayoutEffect(() => {
    if (!aberto) return;
    const b = botao.current!.getBoundingClientRect(), l = lista.current!, m = 8;
    const { offsetWidth: largura, offsetHeight: altura } = l;
    l.style.left = `${Math.max(m, Math.min(b.right - largura, document.documentElement.clientWidth - largura - m))}px`;
    l.style.top = `${b.bottom + 6 + altura > innerHeight - m ? Math.max(m, b.top - altura - 6) : b.bottom + 6}px`;
    l.querySelector<HTMLElement>("[role=menuitem]")?.focus({ preventScroll: true });
  }, [aberto]);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: Event) => { if (!lista.current?.contains(e.target as Node) && !botao.current?.contains(e.target as Node)) setAberto(false); };
    const fechar = () => setAberto(false);
    addEventListener("pointerdown", fora);
    addEventListener("scroll", fechar, { capture: true, passive: true });
    addEventListener("resize", fechar);
    return () => {
      removeEventListener("pointerdown", fora);
      removeEventListener("scroll", fechar, { capture: true });
      removeEventListener("resize", fechar);
    };
  }, [aberto]);

  const sair = () => { setAberto(false); botao.current?.focus({ preventScroll: true }); };
  const tecla = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { e.preventDefault(); sair(); }
    else if (e.key === "Tab") setAberto(false);
    else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      const todos = [...lista.current!.querySelectorAll<HTMLElement>("[role=menuitem]")], n = todos.length, i = todos.indexOf(document.activeElement as HTMLElement);
      todos[{ ArrowDown: (i + 1) % n, ArrowUp: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key]!].focus();
    }
  };

  return (
    <>
      <button ref={botao} type="button" className={`pontos ${className}`.trim()} aria-label={rotulo} aria-haspopup="menu" aria-expanded={aberto}
        aria-controls={aberto ? id : undefined} onClick={() => setAberto((a) => !a)}><Icone nome="mais" tamanho={22} /></button>
      {aberto && createPortal(
        <ul ref={lista} id={id} role="menu" aria-label={rotulo} className="menu-pontos" onKeyDown={tecla}>
          {itens.map((i) => (
            <li key={i.nome} role="none">
              {"href" in i
                ? <Link role="menuitem" tabIndex={-1} href={i.href} onClick={() => setAberto(false)}><Icone nome={i.icone} tamanho={20} />{i.nome}</Link>
                : <button type="button" role="menuitem" tabIndex={-1} onClick={() => { sair(); i.aoEscolher(); }}><Icone nome={i.icone} tamanho={20} />{i.nome}</button>}
            </li>
          ))}
        </ul>, document.body)}
    </>
  );
}

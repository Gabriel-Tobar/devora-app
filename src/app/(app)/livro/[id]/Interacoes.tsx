"use client";

import { useActionState, useOptimistic, useState, useTransition } from "react";
import { Botao } from "@/componentes/Botao";
import { AreaTexto, Campo } from "@/componentes/Campo";
import { Icone } from "@/componentes/Icones";
import { anotar, darNota, terminarLivro } from "../../livros-acoes";

export function Terminar({ id }: { id: string }) {
  const [ocupado, iniciar] = useTransition();
  const [erro, setErro] = useState<string>();
  return (
    <>
      <Botao variante="contorno" disabled={ocupado} onClick={() => iniciar(async () => setErro((await terminarLivro(id)).erro))}>Já terminei</Botao>
      {erro && <p className="aviso" role="alert">{erro}</p>}
    </>
  );
}

export function Nota({ id, nota }: { id: string; nota: number | null }) {
  const [vista, otimista] = useOptimistic(nota);
  const [, iniciar] = useTransition();
  return (
    <div className="nota" role="group" aria-label="Sua nota">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" aria-label={`${n} de 5`} aria-pressed={vista === n}
          onClick={() => iniciar(async () => { const nova = vista === n ? null : n; otimista(nova); await darNota(id, nova); })}>
          <Icone nome="estrela" cheio={(vista ?? 0) >= n} />
        </button>
      ))}
    </div>
  );
}

export function Anotar({ id, pagina }: { id: string; pagina: number }) {
  const [estado, acao, enviando] = useActionState(anotar.bind(null, id), {});
  return (
    <form action={acao} className="pilha">
      <AreaTexto rotulo="Nova anotação" name="texto" placeholder="O que você pensou?" maxLength={5000} required />
      <div className="linha linha-baixo">
        <Campo rotulo="Página (opcional)" name="pagina" type="number" min={1} inputMode="numeric" defaultValue={pagina || undefined} />
        <Botao type="submit" disabled={enviando}>{enviando ? "Salvando" : "Salvar anotação"}</Botao>
      </div>
      {estado.erro && <p className="aviso" role="alert">{estado.erro}</p>}
      {estado.ok && <p className="aviso" role="status">{estado.ok}</p>}
    </form>
  );
}

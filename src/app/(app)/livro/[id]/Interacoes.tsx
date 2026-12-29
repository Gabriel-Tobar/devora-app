"use client";

import { useActionState, useOptimistic, useState, useTransition } from "react";
import { Botao } from "@/componentes/Botao";
import { AreaTexto, Campo } from "@/componentes/Campo";
import { Icone } from "@/componentes/Icones";
import { useRecado } from "@/componentes/Recados";
import { anotar, darNota, favoritar, relerLivro, terminarLivro } from "../../livros-acoes";

/** "Já terminei" ou, em livro terminado, "Ler de novo". */
export function MudarLeitura({ id, terminado }: { id: string; terminado: boolean }) {
  const [ocupado, iniciar] = useTransition();
  const [erro, setErro] = useState<string>();
  const recado = useRecado();
  const mudar = () => iniciar(async () => {
    const r = await (terminado ? relerLivro : terminarLivro)(id);
    setErro(r.erro);
    if (r.ok) recado({ texto: r.ok });
  });
  return (
    <>
      <Botao variante="contorno" disabled={ocupado} onClick={mudar}>{terminado ? "Ler de novo" : "Já terminei"}</Botao>
      {erro && <p className="aviso" role="alert">{erro}</p>}
    </>
  );
}

/** Coração no alto da página do livro. Muda na hora; o servidor confirma depois. */
export function Favoritar({ id, favorito }: { id: string; favorito: boolean }) {
  const [vista, otimista] = useOptimistic(favorito);
  const [, iniciar] = useTransition();
  const recado = useRecado();
  return (
    <Botao variante="icone" className="favoritar" aria-label="Favorito" aria-pressed={vista} onClick={() => iniciar(async () => {
      otimista(!vista);
      const r = await favoritar(id, !vista).catch(() => ({ erro: "Sem conexão. Tente de novo.", ok: undefined }));
      recado({ texto: r.erro ?? r.ok! });
    })}><Icone nome="curtir" cheio={vista} /></Botao>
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

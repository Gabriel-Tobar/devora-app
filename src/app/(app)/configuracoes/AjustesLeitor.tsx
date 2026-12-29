"use client";

import { useState, useTransition } from "react";
import { Botao } from "@/componentes/Botao";
import { contraste, FUNDOS, LETRAS, TAMANHO, type Preferencias } from "@/lib/leitor";
import { salvarPreferencias } from "./acoes";

export function AjustesLeitor({ inicial }: { inicial: Preferencias }) {
  const [p, setP] = useState(inicial);
  const [aviso, setAviso] = useState<{ erro?: string; ok?: string }>({});
  const [ocupado, iniciar] = useTransition();
  const mudar = (parte: Partial<Preferencias>) => { setP({ ...p, ...parte }); setAviso({}); };

  const cores = (rotulo: string, chave: "fundo" | "letra", opcoes: readonly (readonly [string, string])[]) => (
    <div className="ajuste" role="group" aria-label={rotulo}>
      <span>{rotulo}</span>
      <div className="linha">
        {opcoes.map(([cor, nome]) => (
          <button key={cor} type="button" className="cor" style={{ background: cor }} aria-label={`${rotulo}: ${nome}`} aria-pressed={p[chave] === cor}
            onClick={() => mudar({ [chave]: cor })} />
        ))}
        <label className="cor cor-livre" style={opcoes.some(([c]) => c === p[chave]) ? undefined : { background: p[chave] }}>
          <span aria-hidden="true">+</span>
          <input type="color" aria-label={`${rotulo}: outra cor`} value={p[chave]} onChange={(e) => mudar({ [chave]: e.target.value.toUpperCase() })} />
        </label>
      </div>
    </div>
  );

  return (
    <section className="cartao pilha">
      <h2>Leitura</h2>
      <p className="previa" style={{ background: p.fundo, color: p.letra, fontSize: p.tamanho }}>
        Retórica dos namorados, dá-me uma comparação exata e poética para dizer o que foram aqueles olhos de Capitu.
      </p>
      <div className="ajuste" role="group" aria-label="Tamanho do texto">
        <span>Tamanho do texto</span>
        <div className="linha">
          <Botao variante="contorno" aria-label="Diminuir texto" disabled={p.tamanho <= TAMANHO.min} onClick={() => mudar({ tamanho: p.tamanho - TAMANHO.passo })}><small>A</small></Botao>
          <output>{p.tamanho}</output>
          <Botao variante="contorno" aria-label="Aumentar texto" disabled={p.tamanho >= TAMANHO.max} onClick={() => mudar({ tamanho: p.tamanho + TAMANHO.passo })}><big>A</big></Botao>
        </div>
      </div>
      {cores("Fundo", "fundo", FUNDOS)}
      {cores("Letra", "letra", LETRAS)}
      {contraste(p.fundo, p.letra) < 3 && <p className="aviso" role="status">Essas duas cores são parecidas. O texto pode ficar difícil de ler.</p>}
      {aviso.erro && <p className="aviso" role="alert">{aviso.erro}</p>}
      {aviso.ok && <p className="aviso" role="status">{aviso.ok}</p>}
      <Botao largo disabled={ocupado} onClick={() => iniciar(async () => setAviso(await salvarPreferencias(p)))}>{ocupado ? "Salvando" : "Salvar ajustes"}</Botao>
    </section>
  );
}

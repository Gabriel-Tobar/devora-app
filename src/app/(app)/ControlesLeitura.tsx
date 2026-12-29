"use client";

import { Botao } from "@/componentes/Botao";
import { contraste, FUNDOS, LETRAS, TAMANHO, type Preferencias } from "@/lib/leitor";

type Props = { p: Preferencias; mudar: (parte: Partial<Preferencias>) => void; soFundo?: boolean };

/** Tamanho, fundo e letra. Usado em Configurações e dentro do leitor. */
export function ControlesLeitura({ p, mudar, soFundo }: Props) {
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
  if (soFundo) return cores("Fundo", "fundo", FUNDOS);
  return (
    <>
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
    </>
  );
}

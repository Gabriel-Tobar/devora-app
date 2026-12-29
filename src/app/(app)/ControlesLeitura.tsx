"use client";

import { Botao } from "@/componentes/Botao";
import { Icone } from "@/componentes/Icones";
import { contraste, FUNDOS, LETRAS, TAMANHO, type Preferencias } from "@/lib/leitor";

type Props = { p: Preferencias; mudar: (parte: Partial<Preferencias>) => void; soFundo?: boolean };

/** Noite, tamanho, fundo e letra. Usado em Configurações e dentro do leitor. Escolher uma cor desliga a Noite. */
export function ControlesLeitura({ p, mudar, soFundo }: Props) {
  const noite = (
    <div className="ajuste">
      <span id="ajuste-noite">Noite<span className="secundario">Cores quentes e escuras, para ler com a luz apagada</span></span>
      <button type="button" role="switch" className="chave" aria-checked={p.noite} aria-labelledby="ajuste-noite" onClick={() => mudar({ noite: !p.noite })}>
        <span><Icone nome="lua" tamanho={16} cheio /></span>
      </button>
    </div>
  );
  const cores = (rotulo: string, chave: "fundo" | "letra", opcoes: readonly (readonly [string, string])[]) => (
    <div className="ajuste" role="group" aria-label={rotulo}>
      <span>{rotulo}</span>
      <div className="linha">
        {opcoes.map(([cor, nome]) => (
          <button key={cor} type="button" className="cor" style={{ background: cor }} aria-label={`${rotulo}: ${nome}`} aria-pressed={!p.noite && p[chave] === cor}
            onClick={() => mudar({ [chave]: cor, noite: false })} />
        ))}
        <label className="cor cor-livre" style={opcoes.some(([c]) => c === p[chave]) ? undefined : { background: p[chave] }}>
          <span aria-hidden="true">+</span>
          <input type="color" aria-label={`${rotulo}: outra cor`} value={p[chave]} onChange={(e) => mudar({ [chave]: e.target.value.toUpperCase(), noite: false })} />
        </label>
      </div>
    </div>
  );
  if (soFundo) return <>{noite}{cores("Fundo", "fundo", FUNDOS)}</>;
  return (
    <>
      {noite}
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
      {!p.noite && contraste(p.fundo, p.letra) < 3 && <p className="aviso" role="status">Essas duas cores são parecidas. O texto pode ficar difícil de ler.</p>}
    </>
  );
}

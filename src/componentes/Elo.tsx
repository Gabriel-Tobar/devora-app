"use client";

import { useId, useState, useSyncExternalStore } from "react";
import { DIAS_PARA_RELER, ELOS, emLivros, lerElo, pontos, POSTS_POR_DIA, XP, type Elo as TipoElo } from "@/lib/elos";
import { ligarSom, ouvirSom, somLigado, tocar } from "@/lib/som";
import { Barra } from "./Barra";
import { Botao } from "./Botao";
import { Icone } from "./Icones";
import { Janela } from "./Janela";

/** Medalha mordida. A cor muda com o elo. */
export function Medalha({ elo, tamanho = 20, nome = false }: { elo: TipoElo; tamanho?: number; nome?: boolean }) {
  const m = `m${useId()}`;
  return (
    <svg className="medalha" viewBox="0 0 48 48" width={tamanho} height={tamanho} {...(nome ? { role: "img", "aria-label": `Elo ${elo.nome}` } : { "aria-hidden": true })}>
      <mask id={m} maskUnits="userSpaceOnUse" x="0" y="0" width="48" height="48">
        <path fill="#fff" d="M0 0h48v48H0z" />
        <circle cx="33" cy="5" r="6.5" /><circle cx="41" cy="12.5" r="7" /><circle cx="46" cy="22" r="5.5" /><circle cx="44" cy="4" r="9" />
      </mask>
      <g mask={`url(#${m})`}>
        <circle cx="24" cy="24" r="23" fill={elo.cor} />
        {/* Pequena, o aro vira borrão: só o D, maior. */}
        {tamanho >= 30 && <circle cx="24" cy="24" r="16.5" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="2.5" />}
        <path fill="#fff" transform={tamanho < 30 ? "translate(-12.5 -13.5) scale(1.55)" : undefined} d="M17.5 16h6.300c5.2 0 8.7 3.2 8.7 8s-3.5 8-8.7 8h-6.300Zm4.3 3.700v8.600h1.800c2.9 0 4.5-1.5 4.5-4.300s-1.6-4.3-4.5-4.300Z" />
      </g>
    </svg>
  );
}

const COMO: [number, string, string][] = [
  [XP.livro, "Devorar um livro", "Toque em “Já terminei” na página dele. Marcar “Já li” em uma dica não conta."],
  [XP.releitura, "Reler um livro", `Toque em “Ler de novo” e termine outra vez. O mesmo título volta a contar depois de ${DIAS_PARA_RELER} dias.`],
  [XP.dia, "Entrar na Devora", "Uma vez por dia, só de abrir."],
  [XP.post, "Publicar na comunidade", `Até ${POSTS_POR_DIA} por dia. Publicação privada ou excluída não conta.`],
];

function BotaoSom() {
  const ligado = useSyncExternalStore(ouvirSom, somLigado, () => true);
  return (
    <Botao variante="icone" aria-label="Som dos avisos" aria-pressed={ligado} onClick={() => { ligarSom(!ligado); if (!ligado) tocar("xp"); }}>
      <Icone nome={ligado ? "som" : "mudo"} />
    </Botao>
  );
}

export function Mordometro({ xp, dono, aoFechar }: { xp: number; dono?: string; aoFechar: () => void }) {
  const e = lerElo(xp);
  return (
    <Janela titulo="Mordômetro" aoFechar={aoFechar} className="janela-elos">
      <section className="elo-agora" style={{ background: e.elo.fundo }}>
        <Medalha elo={e.elo} tamanho={72} />
        <div>
          <p>{dono ? `Elo de ${dono}` : "Seu elo"}</p>
          <p className="elo-nome">{e.elo.nome}</p>
          <p><strong>{pontos(e.total)} XP</strong></p>
        </div>
        <div className="elo-barra" style={{ "--cor": e.elo.cor } as React.CSSProperties}>
          <Barra valor={e.porcento} rotulo={`Caminho até ${e.proximo?.nome ?? "o fim"}`} />
          <p>{e.proximo ? <><span>{pontos(e.dentro)} de {pontos(e.meta)} XP</span><span>faltam {pontos(e.falta)} para {e.proximo.nome}</span></> : <span>Último elo. Não sobrou nem migalha.</span>}</p>
        </div>
      </section>
      <section className="pilha elo-como">
        <h3>Como ganhar XP</h3>
        <ul>
          {COMO.map(([n, o, como]) => <li key={o}><span className="elo-vale">+{n}</span><span><strong>{o}</strong><span className="secundario">{como}</span></span></li>)}
        </ul>
      </section>
      <section className="pilha">
        <h3>Todos os elos</h3>
        <ol className="elos">
          {ELOS.map((o, i) => (
            <li key={o.nome} className={i === e.indice ? "elo-atual" : i > e.indice ? "elo-longe" : undefined} aria-current={i === e.indice ? "true" : undefined}>
              <Medalha elo={o} tamanho={36} />
              <span><strong>{o.nome}</strong><span className="secundario">{o.de ? `a partir de ${pontos(o.de)} XP, o mesmo que ${emLivros(o.de)}` : "todo mundo começa aqui"}</span></span>
              {i === e.indice && <span className="elo-aqui">{dono ? "Está aqui" : "Você"}</span>}
              {i < e.indice && <span className="secundario">Feito</span>}
            </li>
          ))}
        </ol>
      </section>
      <footer className="janela-pe">
        <Botao href="/classificacao" onClick={aoFechar}><Icone nome="classificacao" tamanho={20} />Ver classificação</Botao>
        <BotaoSom />
      </footer>
    </Janela>
  );
}

/** Etiqueta com o elo. Tocar abre o Mordômetro na mesma tela. `dono`: nome da pessoa, quando não é quem está vendo. */
export function Elo({ xp, dono }: { xp: number; dono?: string }) {
  const [aberto, setAberto] = useState(false);
  const { elo } = lerElo(xp);
  return (
    <>
      <button type="button" className="elo" style={{ background: elo.fundo }} aria-haspopup="dialog" aria-label={`Elo ${elo.nome}${dono ? ` de ${dono}` : ""}, ver o Mordômetro`} onClick={() => setAberto(true)}>
        <Medalha elo={elo} />{elo.nome}
      </button>
      {aberto && <Mordometro xp={xp} dono={dono} aoFechar={() => setAberto(false)} />}
    </>
  );
}

/** Cartão do painel em Hoje: elo, XP e o que falta. O cartão todo abre o Mordômetro. */
export function CartaoElo({ xp }: { xp: number }) {
  const [aberto, setAberto] = useState(false);
  const e = lerElo(xp);
  return (
    <>
      <button type="button" className="cartao cartao-elo" aria-haspopup="dialog" onClick={() => setAberto(true)}>
        <Medalha elo={e.elo} tamanho={64} />
        <span className="cartao-elo-texto">
          <span className="secundario">Mordômetro</span>
          <span className="elo-nome">{e.elo.nome}</span>
        </span>
        <span className="cartao-elo-xp"><strong>{pontos(e.total)}</strong> XP</span>
        <span className="elo-barra" style={{ "--cor": e.elo.cor } as React.CSSProperties}>
          <Barra valor={e.porcento} rotulo={`Caminho até ${e.proximo?.nome ?? "o fim"}`} />
          <span className="secundario">{e.proximo ? `Faltam ${pontos(e.falta)} XP para ${e.proximo.nome}` : "Você chegou ao último elo"}</span>
        </span>
      </button>
      {aberto && <Mordometro xp={xp} aoFechar={() => setAberto(false)} />}
    </>
  );
}

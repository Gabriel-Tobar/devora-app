"use client";

import { useId, useState } from "react";
import { TONS, type SeloNaTela } from "@/lib/selos";
import { Barra } from "./Barra";
import { Botao } from "./Botao";
import { TRACOS } from "./Icones";
import { Janela } from "./Janela";

/** Borda ondulada, como a de um selo de lacre. */
const ONDAS = 14, PONTO = (i: number) => { const a = (i / ONDAS) * 2 * Math.PI - Math.PI / 2; return `${(24 + 20.6 * Math.cos(a)).toFixed(2)} ${(24 + 20.6 * Math.sin(a)).toFixed(2)}`; };
const BORDA = `M${PONTO(0)}${Array.from({ length: ONDAS }, (_, i) => `A4.95 4.95 0 0 1 ${PONTO(i + 1)}`).join("")}Z`;

export function DesenhoSelo({ selo, tamanho = 72, apagado = false }: { selo: Pick<SeloNaTela, "icone" | "tom">; tamanho?: number; apagado?: boolean }) {
  const { fundo, cor } = apagado ? { fundo: "#e9e6e0", cor: "#a5a099" } : TONS[selo.tom];
  return (
    <svg className="selo-desenho" viewBox="0 0 48 48" width={tamanho} height={tamanho} aria-hidden="true">
      <path d={BORDA} fill={fundo} />
      <circle cx="24" cy="24" r="17.4" fill="none" stroke={cor} strokeOpacity={apagado ? 0.5 : 0.35} strokeWidth="1" />
      <path d={TRACOS[selo.icone]} transform="translate(12 12)" fill="none" stroke={cor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** O pato dourado de quem fundou a Devora. Pequeno, perde os detalhes e cresce dentro do selo. */
export function Pato({ tamanho = 20, nome = false }: { tamanho?: number; nome?: boolean }) {
  const id = `p${useId()}`, mini = tamanho < 40;
  return (
    <svg className="selo-pato" viewBox="0 0 48 48" width={tamanho} height={tamanho} {...(nome ? { role: "img", "aria-label": "Esfomeado, fundou a Devora" } : { "aria-hidden": true })}>
      <clipPath id={id}><path d={BORDA} /></clipPath>
      <path d={BORDA} fill="#c98600" />
      <circle cx="24" cy="24" r={mini ? 19.5 : 18.2} fill="#f8bd17" />
      {!mini && <circle cx="24" cy="24" r="16" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1" />}
      <g transform={mini ? "translate(-6.2 -5.8) scale(1.26)" : "translate(1.2 .8) scale(.95)"}>
        <path fill="#fff" d="M10.6 23.2c2.6 1.9 6 2 8.7.6 1.5-.8 1.9-2 1.5-3.6a6.9 6.9 0 1 1 12.7.2c-.4 1.2-.1 2.1.7 3.1 2.1 2.7 2.3 6.2.2 9-2.3 3-6.1 4.2-10.9 4.2-7.9 0-13.4-4.9-12.9-13.5Z" />
        <path fill="#ff5a1f" d="M32.6 13.9l7.4.5c.5 0 .6.6.2.8l-6.6 2.7ZM33.5 18.6l5.3 1.5c.5.2.4.8 0 .9l-6 .6Z" />
        <circle cx="29" cy="15.3" r="1.45" fill="#141414" />
        <path fill="none" stroke="#c98600" strokeWidth="1.9" strokeLinecap="round" d="M17.2 27.8c2 3.3 7.6 3.7 10.4.2" />
      </g>
      <g clipPath={`url(#${id})`}><path className="selo-luz" fill="#fff" fillOpacity=".5" d="M-26 52L-6-6h9L-17 52Z" /></g>
    </svg>
  );
}

function JanelaFundador({ dono, aoFechar }: { dono?: string; aoFechar: () => void }) {
  return (
    <Janela titulo="Esfomeado" aoFechar={aoFechar}>
      <div className="selo-aberto selo-aberto-ouro">
        <Pato tamanho={148} />
        <p className="selo-frase">É um selo dado apenas para quem fundou a Devora.</p>
        <p className="secundario">Não dá para ganhar, e ele não está na lista de selos. {dono ? `${dono} tem` : "Você tem"} porque a Devora nasceu dessa fome.</p>
      </div>
    </Janela>
  );
}

/** Selo de quem fundou, ao lado do elo. Tocar conta o que ele é. */
export function Fundador({ dono, completo = false }: { dono?: string; completo?: boolean }) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <button type="button" className={completo ? "elo elo-ouro" : "elo elo-ouro elo-so-pato"} aria-haspopup="dialog" aria-label={`Selo Esfomeado${dono ? ` de ${dono}` : ""}, saber o que é`} onClick={() => setAberto(true)}>
        <Pato tamanho={completo ? 30 : 24} />{completo && "Esfomeado"}
      </button>
      {aberto && <JanelaFundador dono={dono} aoFechar={() => setAberto(false)} />}
    </>
  );
}

export function JanelaSelo({ selo, dono, aoFechar, verTodos = false }: { selo: SeloNaTela; dono?: string; aoFechar: () => void; verTodos?: boolean }) {
  const { ganhoEm, feito = 0, meta = 1 } = selo;
  return (
    <Janela titulo={selo.nome} aoFechar={aoFechar}>
      <div className="selo-aberto">
        <DesenhoSelo selo={selo} tamanho={148} apagado={!ganhoEm} />
        <p className="selo-frase">{selo.como}</p>
        {ganhoEm ? <p className="secundario">{dono ? `${dono} ganhou` : "Você ganhou"} {ganhoEm === "agora" ? ganhoEm : `em ${ganhoEm}`}.</p>
          : <>
            {selo.quando && <p className="secundario">{selo.quando}.</p>}
            {meta > 1 && <div className="selo-conta"><Barra valor={(feito / meta) * 100} rotulo={`Caminho até ${selo.nome}`} /><span>{feito} de {meta}</span></div>}
          </>}
        {verTodos && <Botao href="/perfil#selos" largo onClick={aoFechar}>Ver meus selos</Botao>}
      </div>
    </Janela>
  );
}

/** Grade de selos. Com `dono`, são os de outra pessoa. Tocar em um conta como ele é ganho. */
export function GradeSelos({ selos, dono }: { selos: SeloNaTela[]; dono?: string }) {
  const [aberto, setAberto] = useState<SeloNaTela | null>(null);
  return (
    <>
      <ul className="selos">
        {selos.map((s) => {
          const { ganhoEm, feito = 0, meta = 1 } = s;
          return (
            <li key={s.id}>
              <button type="button" aria-haspopup="dialog" aria-label={`Selo ${s.nome}${ganhoEm ? "" : ", ainda não ganhou"}`} onClick={() => setAberto(s)}>
                <DesenhoSelo selo={s} apagado={!ganhoEm} />
                <strong>{s.nome}</strong>
                {!ganhoEm && (meta > 1 && feito > 0 ? <span className="secundario">{feito} de {meta}</span> : s.quando && <span className="secundario">{s.quando}</span>)}
              </button>
            </li>
          );
        })}
      </ul>
      {aberto && <JanelaSelo selo={aberto} dono={dono} aoFechar={() => setAberto(null)} />}
    </>
  );
}

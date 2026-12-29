"use client";

import { useEffect } from "react";
import { lerElo, pontos, type Elo } from "@/lib/elos";
import { tocar } from "@/lib/som";
import type { SeloNaTela } from "@/lib/selos";
import { Icone } from "./Icones";
import { DesenhoSelo } from "./Selo";
import { useSumir } from "./useSumir";

const MORDIDAS = [[41, 12.5, 7], [33, 5, 6.5], [46, 22, 5.5], [44, 4, 9]] as const;
const MIGALHAS = [[34, -30, 4], [48, -12, 3], [44, 10, 3.5], [18, -40, 2.5], [58, -32, 2.5]] as const;

/** A medalha entra inteira e é mordida na frente da pessoa. As mordidas têm a cor do cartão. */
function MedalhaMordida({ elo, className = "" }: { elo: Elo; className?: string }) {
  return (
    <svg className={`ganho-medalha ${className}`.trim()} viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="23" fill={elo.cor} />
      <circle cx="24" cy="24" r="16.5" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="2.5" />
      <path fill="#fff" d="M17.5 16h6.3c5.2 0 8.7 3.2 8.7 8s-3.5 8-8.7 8h-6.3Zm4.3 3.7v8.6h1.8c2.9 0 4.5-1.5 4.5-4.3s-1.6-4.3-4.5-4.3Z" />
      {MORDIDAS.map(([x, y, r], i) => <circle key={x} className="ganho-dente" cx={x} cy={y} r={r} style={{ animationDelay: `${0.38 + i * 0.05}s` }} />)}
      {MIGALHAS.map(([x, y, r], i) => <circle key={x} className="ganho-migalha" cx="38" cy="10" r={r} fill={elo.cor} style={{ "--x": `${x}px`, "--y": `${y}px`, animationDelay: `${0.4 + i * 0.03}s` } as React.CSSProperties} />)}
    </svg>
  );
}

export type Ganhou = { n: number; de: number; para: number; motivo: string };

/** Aviso de XP no canto da tela. Tocar abre o Mordômetro. Subir de elo tem animação e som próprios. */
export function CartaoGanho({ ganhou: { de, para, motivo }, aoAbrir, aoSumir }: { ganhou: Ganhou; aoAbrir: () => void; aoSumir: () => void }) {
  const antes = lerElo(de), agora = lerElo(para), subiu = agora.indice > antes.indice;
  const { saindo, fechar, segurar } = useSumir(subiu ? 10_000 : 7000, aoSumir);
  useEffect(() => tocar(subiu ? "elo" : "xp", 0.36), [subiu]); // junto com as mordidas da animação
  const titulo = subiu ? `Você chegou a ${agora.elo.nome}` : `+${pontos(para - de)} XP`;
  return (
    <div className={`ganho${subiu ? " ganho-subiu" : ""}${saindo ? " saindo" : ""}`} {...segurar}
      style={{ "--cor": agora.elo.cor, "--atras": subiu ? agora.elo.fundo : "#fff" } as React.CSSProperties}>
      <button type="button" className="ganho-abrir" aria-haspopup="dialog" aria-label={`${titulo}. ${motivo} Ver o Mordômetro`} onClick={aoAbrir}>
        <span className="ganho-palco">
          {subiu && <><span className="ganho-raios" /><MedalhaMordida elo={antes.elo} className="ganho-velha" /></>}
          <MedalhaMordida elo={agora.elo} className={subiu ? "ganho-nova" : ""} />
        </span>
        <span className="ganho-texto">
          <strong className="ganho-titulo">{titulo}</strong>
          <span>{subiu && `+${pontos(para - de)} XP. `}{motivo}</span>
        </span>
        <span className="ganho-caminho">
          <span className="barra"><span style={{ width: `${agora.porcento}%`, "--antes": `${subiu ? 0 : antes.porcento}%` } as React.CSSProperties} /></span>
          <span className="ganho-pe"><span>{agora.proximo ? `Faltam ${pontos(agora.falta)} XP para ${agora.proximo.nome}` : "Último elo"}</span><Icone nome="avancar" tamanho={16} /></span>
        </span>
      </button>
      <button type="button" className="aviso-fechar" aria-label="Fechar aviso" onClick={fechar}><Icone nome="fechar" tamanho={16} /></button>
    </div>
  );
}

/** Aviso de selo novo: o selo cai como um carimbo. Tocar abre o selo. */
export function CartaoSelo({ selo, aoVer, aoAbrir, aoSumir }: { selo: SeloNaTela; aoVer: (id: string) => void; aoAbrir: () => void; aoSumir: () => void }) {
  const { saindo, fechar, segurar } = useSumir(9000, aoSumir);
  useEffect(() => tocar("selo", 0.3), []); // junto com a batida da animação
  useEffect(() => aoVer(selo.id), [aoVer, selo.id]);
  return (
    <div className={`ganho ganho-selo${saindo ? " saindo" : ""}`} {...segurar}>
      <button type="button" className="ganho-abrir" aria-haspopup="dialog" aria-label={`Selo novo: ${selo.nome}. ${selo.como} Ver o selo`} onClick={aoAbrir}>
        <span className="ganho-palco"><span className="ganho-onda" /><DesenhoSelo selo={selo} tamanho={84} /></span>
        <span className="ganho-texto"><span>Selo novo</span><strong className="ganho-titulo">{selo.nome}</strong><span>{selo.como}</span></span>
      </button>
      <button type="button" className="aviso-fechar" aria-label="Fechar aviso" onClick={fechar}><Icone nome="fechar" tamanho={16} /></button>
    </div>
  );
}

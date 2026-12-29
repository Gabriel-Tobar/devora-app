import type { ReactNode } from "react";
import { LETRAS } from "./logo-tracos";

export type CenaErro = "perdida" | "engasgo" | "estante";

const QUATRO = "M88 8H142V108H168V146H142V180H96V146H10V106ZM96 108V62L64 108Z";

/** Para cada letra da logo tombada: meio, quanto anda e quanto gira. */
const TOMBO = [[92, 0, 14, -12], [255, 6, -8, 16], [400, 4, 20, -28], [572, -6, 0, 22], [738, 0, 18, -9], [902, 10, 2, 34]] as const;

const CENAS: Record<CenaErro, ReactNode> = {
  // 404 com o "O" mordido da logo no lugar do zero.
  perdida: (
    <svg viewBox="0 -70 580 270">
      <g fill="var(--k)" stroke="var(--k)" strokeWidth="10" strokeLinejoin="round">
        <path d={QUATRO} fillRule="evenodd" /><path d={QUATRO} fillRule="evenodd" transform="translate(402)" />
      </g>
      <path className="cena-o" d={LETRAS[3]} fill="var(--o)" fillRule="evenodd" transform="translate(-282)" />
      <g fill="var(--o)">
        {[[262, 2, 9], [288, -22, 13], [316, -4, 7], [304, -46, 6]].map(([x, y, r], i) => (
          <circle key={i} className="cena-migalha" cx={x} cy={y} r={r} style={{ animationDelay: `${i * 0.18}s` }} />
        ))}
      </g>
    </svg>
  ),
  // As letras da logo caem e ficam tombadas.
  engasgo: (
    <svg viewBox="-30 -30 1060 260">
      {TOMBO.map(([cx, x, y, giro], i) => (
        <g key={i} className="cena-letra" style={{ animationDelay: `${i * 0.07}s` }}>
          <path d={LETRAS[i]} fill={i % 3 === 1 ? "var(--k)" : "var(--o)"} fillRule="evenodd" transform={`translate(${x} ${y}) rotate(${giro} ${cx} 92)`} />
        </g>
      ))}
    </svg>
  ),
  // Prateleira com um lugar vazio.
  estante: (
    <svg viewBox="0 0 420 230">
      <rect x="40" y="46" width="46" height="164" rx="8" fill="var(--k)" /><rect x="52" y="70" width="22" height="8" rx="4" fill="var(--o)" />
      <rect x="92" y="22" width="56" height="188" rx="8" fill="var(--o)" /><circle cx="120" cy="60" r="12" fill="var(--branco)" />
      <rect className="cena-vaga" x="158" y="44" width="58" height="164" rx="8" fill="none" stroke="var(--o)" strokeWidth="4" strokeDasharray="10 9" />
      <rect x="226" y="60" width="44" height="150" rx="8" fill="var(--pessego)" />
      <g className="cena-tomba"><rect x="276" y="30" width="48" height="180" rx="8" fill="var(--k)" /><rect x="289" y="150" width="22" height="34" rx="6" fill="var(--o)" /></g>
      <rect x="10" y="210" width="400" height="12" rx="6" fill="var(--l)" />
    </svg>
  ),
};

type Props = { cena: CenaErro; titulo: string; texto: string; children: ReactNode; /** Dentro do app, com o menu na tela. */ dentro?: boolean };

export function TelaErro({ cena, titulo, texto, children, dentro }: Props) {
  const miolo = (
    <>
      <div className={`cena cena-${cena}`} aria-hidden="true">{CENAS[cena]}</div>
      <h1>{titulo}</h1>
      <p className="secundario">{texto}</p>
      <div className="linha">{children}</div>
    </>
  );
  return dentro ? <section className="tela-erro tela-erro-dentro">{miolo}</section> : <main className="tela-erro">{miolo}</main>;
}

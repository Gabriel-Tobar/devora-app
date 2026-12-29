import Link from "next/link";
import { propsCapa, type LivroNaTela } from "@/lib/livros/dados";
import { Capa } from "./Capa";

type Enfeite = "faixas" | "titulo" | "bolas" | "etiqueta" | "sol";
type Lombada = { x: number; l: number; a: number; fundo: string; cor: string; enfeite: Enfeite; giro?: number };

const CHAO = 262, ESCURO = "#c43a06";
const [B, K, P, O] = ["var(--branco)", "var(--k)", "var(--pessego)", "var(--o)"];
const ESQUERDA: Lombada[] = [
  { x: 14, l: 38, a: 168, fundo: B, cor: O, enfeite: "faixas" },
  { x: 56, l: 30, a: 138, fundo: K, cor: P, enfeite: "titulo" },
  { x: 90, l: 50, a: 194, fundo: P, cor: K, enfeite: "etiqueta" },
  { x: 144, l: 34, a: 154, fundo: ESCURO, cor: B, enfeite: "bolas" },
];
/** Sem fila, o meio também é de lombadas, com um lugar vago para o próximo livro. */
const MEIO: Lombada[] = [
  { x: 182, l: 46, a: 180, fundo: K, cor: O, enfeite: "sol" },
  { x: 232, l: 28, a: 144, fundo: B, cor: K, enfeite: "titulo" },
  { x: 330, l: 40, a: 170, fundo: B, cor: ESCURO, enfeite: "etiqueta", giro: 11 },
];
/** Um livro só na fila: dois enfeites ao lado, para ele não ficar perdido. */
const VIZINHOS: Lombada[] = [MEIO[0], { x: 352, l: 34, a: 148, fundo: B, cor: ESCURO, enfeite: "etiqueta", giro: 10 }];

function Desenho({ l, a, cor, enfeite }: Lombada) {
  const m = l / 2;
  if (enfeite === "faixas") return <g fill={cor}><rect y="18" width={l} height="9" /><rect y="32" width={l} height="4" /><rect y={a - 34} width={l} height="16" /></g>;
  if (enfeite === "titulo") return <g fill={cor}><rect x={m - 4} y="20" width="8" height={a * 0.48} rx="4" /><circle cx={m} cy={a - 22} r="6" /></g>;
  if (enfeite === "bolas") return <g fill={cor}>{[24, 42, 60].map((y) => <circle key={y} cx={m} cy={y} r="6" />)}<rect y={a - 26} width={l} height="6" /></g>;
  if (enfeite === "sol") return <g fill={cor}><circle cx={m} cy="38" r="13" /><rect y={a - 40} width={l} height="22" /></g>;
  return <g fill={cor}><rect x="8" y="26" width={l - 16} height="54" rx="6" /><rect x={m - 3} y="98" width="6" height={a - 126} rx="3" opacity=".55" /></g>;
}

const Livro = ({ i, ...b }: Lombada & { i: number }) => (
  <g className="prateleira-livro" style={{ animationDelay: `${0.05 + i * 0.05}s` }}>
    <g transform={`translate(${b.x} ${CHAO - b.a})${b.giro ? ` rotate(${b.giro} ${b.l} ${b.a})` : ""}`}>
      <rect width={b.l} height={b.a} rx="6" fill={b.fundo} /><Desenho {...b} />
    </g>
  </g>
);

/** Estante desenhada do cartão "Qual vai ser o próximo?". Com fila, os próximos livros ficam de frente e abrem ao tocar. */
export function Prateleira({ fila }: { fila: LivroNaTela[] }) {
  const capas = fila.slice(0, 3);
  return (
    <div className="prateleira">
      <svg viewBox="0 0 560 292" aria-hidden="true">
        <mask id="pd" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512"><path fill="#fff" d="M0 0h512v512H0z" /><circle cx="346" cy="94" r="58" /><circle cx="402" cy="176" r="54" /><circle cx="430" cy="90" r="60" /></mask>
        <circle cx="290" cy="150" r="142" fill="#fff" opacity=".13" /><circle cx="290" cy="150" r="96" fill="#fff" opacity=".1" />
        {[...ESQUERDA, ...(!capas.length ? MEIO : capas.length === 1 ? VIZINHOS : [])].map((b, i) => <Livro key={b.x} i={i} {...b} />)}
        {!capas.length && <rect className="cena-vaga" x="266" y="98" width="50" height="162" rx="8" fill="none" stroke="#fff" strokeWidth="4" strokeDasharray="10 9" />}
        {/* Pilha com o D mordido em cima. */}
        {[[402, 232, 140, K, P], [414, 204, 118, B, O], [406, 178, 130, P, K]].map(([x, y, l, fundo, cor], i) => (
          <g key={i} className="prateleira-livro" style={{ animationDelay: `${0.3 + i * 0.06}s` }}>
            <rect x={x} y={y} width={l} height={i ? 27 : 30} rx="6" fill={String(fundo)} /><rect x={Number(x) + 14} y={y} width="8" height={i ? 27 : 30} fill={String(cor)} /><rect x={Number(x) + 34} y={Number(y) + 11} width={Number(l) * 0.42} height="6" rx="3" fill={String(cor)} />
          </g>
        ))}
        <g className="prateleira-livro" style={{ animationDelay: ".5s" }}>
          <g transform="translate(411 72) scale(.248)"><path mask="url(#pd)" fill="#fff" fillRule="evenodd" d="M118 86H246C356 86 422 156 422 256S356 426 246 426H118Q104 426 104 412V100Q104 86 118 86ZM184 166V346H244C312 346 342 320 342 256S312 166 244 166Z" /></g>
        </g>
        <g fill="#fff">{[[520, 84, 6], [536, 108, 4], [516, 60, 4]].map(([x, y, r], i) => <circle key={x} className="cena-migalha" cx={x} cy={y} r={r} style={{ animationDelay: `${i * 0.25}s` }} />)}</g>
        <rect x="-60" y={CHAO} width="680" height="13" rx="6.5" fill="var(--k)" />
      </svg>
      {capas.length > 0 && (
        <ul className={`prateleira-capas prateleira-${capas.length}`}>
          {capas.map((l) => <li key={l.id}><Link href={`/livro/${l.id}`} aria-label={`Abrir ${l.titulo}`}><Capa {...propsCapa(l)} /></Link></li>)}
        </ul>
      )}
    </div>
  );
}

import type { StatusLivro } from "@/lib/supabase/tipos";
import { limitar } from "./Barra";

export const MODELOS = ["laranja", "preto", "branco"] as const;
export type ModeloCapa = (typeof MODELOS)[number];

export const comoModelo = (valor: string | null): ModeloCapa =>
  MODELOS.find((m) => m === valor) ?? "laranja";


type Props = {
  titulo: string;
  autor?: string;
  modelo?: ModeloCapa;
  /** URL da imagem. Sem ela, usa a capa pronta. */
  imagem?: string | null;
  /** Porcentagem colorida, de baixo para cima. Sem valor, a capa aparece normal. */
  lido?: number;
};

/** Quanto da capa fica colorido na estante, nas pastas e na fila. */
export function corDaCapa(status: StatusLivro, progresso: number) {
  if (status === "devorado") return 100;
  if (status === "fila") return 0;
  return limitar(progresso);
}

const DESENHOS: Record<ModeloCapa, React.ReactNode> = {
  preto: (
    <>
      <path d="M14 34Q50 -2 86 34Q50 70 14 34Z" fill="var(--o)" />
      <circle cx="50" cy="34" r="14" fill="var(--k)" />
    </>
  ),
  branco: (
    <>
      <circle cx="50" cy="34" r="35" fill="var(--o)" />
      <circle cx="50" cy="34" r="17.5" fill="var(--branco)" />
    </>
  ),
  laranja: (
    <path fill="var(--branco)" d="M20 0h27v14H20zM20 16.5h27v13.5H20zM54 0h27v30H54zM20 37h27v30H20zM54 37h27v14H54zM54 53.5h27v13.5H54z" />
  ),
};

function Face({ titulo, autor, modelo = "laranja", imagem }: Omit<Props, "lido">) {
  if (imagem) {
    // URL assinada e de curta duração: o otimizador de imagens não ajuda aqui.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={imagem} alt="" draggable={false} decoding="async" loading="lazy" />;
  }
  return (
    <span className={`capa-pronta capa-${modelo}${titulo.length > 20 ? " capa-longa" : ""}`}>
      <svg viewBox="0 0 100 68" aria-hidden="true">{DESENHOS[modelo]}</svg>
      <span className="capa-texto">
        <strong>{titulo}</strong>
        {autor && <span>{autor}</span>}
      </span>
    </span>
  );
}

export function Capa({ lido, ...face }: Props) {
  const nome = face.autor ? `${face.titulo}, de ${face.autor}` : face.titulo;
  if (lido === undefined) {
    return <span className="capa" role="img" aria-label={`Capa de ${nome}`}><Face {...face} /></span>;
  }
  const v = limitar(lido);
  return (
    <span className="capa" role="img" aria-label={`Capa de ${nome}, ${Math.round(v)}% lido`}
      style={{ "--lido": `${v}%` } as React.CSSProperties}>
      {/* Duas camadas só no meio da leitura: o filtro cinza é caro de desenhar. */}
      {v < 100 && <span className="capa-cinza"><Face {...face} /></span>}
      {v > 0 && <span className="capa-cor"><Face {...face} /></span>}
    </span>
  );
}

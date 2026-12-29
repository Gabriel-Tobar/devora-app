type Props = { valor: number; rotulo: string; sobre?: "claro" | "laranja" };

export const limitar = (valor: number) => (Number.isFinite(valor) ? Math.min(100, Math.max(0, valor)) : 0);

/** Barra de progresso (0 a 100) com a mordida na ponta. */
export function Barra({ valor, rotulo, sobre = "claro" }: Props) {
  const v = limitar(valor);
  return (
    <span className={`barra barra-${sobre}`} role="progressbar" aria-label={rotulo}
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v)}>
      {v > 0 && <span style={{ width: `${v}%` }} />}
    </span>
  );
}

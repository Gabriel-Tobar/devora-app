import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export type VarianteBotao =
  | "principal" | "escuro" | "escuro-no-laranja" | "contorno" | "contorno-no-preto" | "icone" | "texto";

type Comum = { variante?: VarianteBotao; largo?: boolean; children: ReactNode; className?: string };
type Props = Comum &
  (({ href: string } & Omit<ComponentProps<typeof Link>, "href">) | ({ href?: undefined } & ComponentProps<"button">));

/** Botão que enche de baixo para cima. Só com ícone, passe sempre `aria-label`. */
export function Botao({ variante = "principal", largo, className = "", ...resto }: Props) {
  const classe = `bt bt-${variante}${largo ? " bt-largo" : ""} ${className}`.trim();
  if (resto.href !== undefined) return <Link className={classe} {...resto} />;
  return <button type="button" className={classe} {...resto} />;
}

import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

/**
 * principal: laranja. claro: branco, para usar sobre laranja.
 * contorno: borda laranja. neutro: branco sobre o fundo do app. icone: redondo.
 */
export type VarianteBotao = "principal" | "claro" | "contorno" | "neutro" | "icone" | "texto";

type Comum = { variante?: VarianteBotao; largo?: boolean; children: ReactNode; className?: string };
type Props = Comum &
  (({ href: string } & Omit<ComponentProps<typeof Link>, "href">) | ({ href?: undefined } & ComponentProps<"button">));

/** Botão que enche com bolhas. Só com ícone, passe sempre `aria-label`. */
export function Botao({ variante = "principal", largo, className = "", ...resto }: Props) {
  const classe = `bt bt-${variante}${largo ? " bt-largo" : ""} ${className}`.trim();
  if (resto.href !== undefined) return <Link className={classe} {...resto} />;
  return <button type="button" className={classe} {...resto} />;
}

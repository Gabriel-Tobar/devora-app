import { LETRAS, LOGO_ALTURA } from "./logo-tracos";

/** Logo escrita. A largura vem do CSS (.logo) ou da propriedade. */
export function Logo({ largura = 128, animada = false }: { largura?: number; animada?: boolean }) {
  return (
    <svg className={animada ? "logo logo-animada" : "logo"} viewBox={`0 0 1000 ${LOGO_ALTURA}`} width={largura}
      height={(largura * LOGO_ALTURA) / 1000} role="img" aria-label="Devora">
      {LETRAS.map((d, i) => (
        <path key={i} d={d} fill="var(--o)" fillRule="evenodd" style={animada ? { animationDelay: `${i * 0.09}s` } : undefined} />
      ))}
    </svg>
  );
}

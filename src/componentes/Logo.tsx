// Logo provisória. Quando a final chegar, só este arquivo muda.
const FORMA =
  "M7 2H24A5.5 5.5 0 0 0 31 10A5.5 5.5 0 0 0 40 17V42a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Z";

type PropsForma = { largura?: number; cor?: string; className?: string };

/** O livro mordido, sem o nome. */
export function FormaMordida({ largura = 42, cor = "var(--o)", className }: PropsForma) {
  return (
    <svg className={className} viewBox="0 0 42 49" width={largura} height={(largura * 49) / 42} aria-hidden="true">
      <path fill={cor} d={FORMA} />
    </svg>
  );
}

/** A forma inteira levando as duas mordidas, para o carregamento. */
export function LogoAnimada({ largura = 104 }: { largura?: number }) {
  return (
    <svg className="logo-animada" viewBox="0 0 42 49" width={largura} height={(largura * 49) / 42} aria-hidden="true">
      <rect x="2" y="2" width="38" height="45" rx="5" fill="var(--o)" />
      {/* O retângulo tapa o canto arredondado que as mordidas deixam sobrar. */}
      <path className="mordida mordida-1" d="M28.56 -.43a5.5 5.5 0 1 0 0 11a5.5 5.5 0 1 0 0-11Z" fill="var(--w)" />
      <path className="mordida mordida-2" d="M31 10A5.7 5.7 0 0 0 40 17L43 17V-1H28.56V5.07Z" fill="var(--w)" />
    </svg>
  );
}

export function Logo({ tamanho = "g" }: { tamanho?: "g" | "m" }) {
  return (
    <span className={`logo logo-${tamanho}`}>
      <FormaMordida largura={tamanho === "g" ? 34 : 26} />
      <span className="logo-nome">devora</span>
    </span>
  );
}

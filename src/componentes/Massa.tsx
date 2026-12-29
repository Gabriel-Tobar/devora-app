import { Logo } from "./Logo";

declare module "react" {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      "devora-massa": React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & { modo: "abertura" | "carregamento" };
    }
  }
}

/** Logo feita de massa. Quem anima é public/massa.js, que funciona antes de o React assumir a página. */
export function Massa({ modo, largura = 240 }: { modo: "abertura" | "carregamento"; largura?: number }) {
  return <devora-massa modo={modo} style={{ width: largura }}><Logo largura={largura} /></devora-massa>;
}

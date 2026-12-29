import { Logo } from "@/componentes/Logo";
import { FundoMovel } from "./FundoMovel";

export default function LayoutAcesso({ children }: { children: React.ReactNode }) {
  return (
    <main className="acesso">
      <FundoMovel />
      <div className="acesso-cartao">
        <Logo largura={190} />
        {children}
      </div>
    </main>
  );
}

import { FormaMordida, Logo } from "@/componentes/Logo";

export default function LayoutAcesso({ children }: { children: React.ReactNode }) {
  return (
    <main className="acesso">
      <FormaMordida className="acesso-mordida" cor="var(--k)" />
      <div className="acesso-cartao">
        <Logo />
        {children}
      </div>
    </main>
  );
}

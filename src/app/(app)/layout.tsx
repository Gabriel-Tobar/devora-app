import { Suspense } from "react";
import { Carregamento } from "@/componentes/Carregamento";
import { Menu } from "@/componentes/Menu";
import { exigirConta } from "@/lib/supabase/servidor";

async function Protegido({ children }: { children: React.ReactNode }) {
  await exigirConta();
  return (
    <div className="app">
      <main className="conteudo">{children}</main>
      <Menu />
    </div>
  );
}

// O limite fica aqui, e não em loading.tsx: cobre a entrada no app,
// mas não aparece no login nem a cada troca de aba.
export default function LayoutApp({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<Carregamento />}>
      <Protegido>{children}</Protegido>
    </Suspense>
  );
}

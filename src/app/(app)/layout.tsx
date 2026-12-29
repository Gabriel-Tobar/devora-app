import { Suspense } from "react";
import { Carregamento } from "@/componentes/Carregamento";
import { SemInternet } from "@/componentes/SemInternet";
import { Menu } from "@/componentes/Menu";
import { buscarPerfil } from "@/lib/livros/dados";

async function Protegido({ children }: { children: React.ReactNode }) {
  const { nome, email, foto } = await buscarPerfil();
  return (
    <div className="app">
      <main className="conteudo">{children}</main>
      <SemInternet />
      <Menu nome={nome || email} foto={foto} />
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

import Link from "next/link";
import { Suspense } from "react";
import { Botao } from "@/componentes/Botao";
import { Carregamento } from "@/componentes/Carregamento";
import { Icone } from "@/componentes/Icones";
import { Logo } from "@/componentes/Logo";
import { SemInternet } from "@/componentes/SemInternet";
import { Menu } from "@/componentes/Menu";
import { buscarPassos, buscarPerfil } from "@/lib/livros/dados";

async function Protegido({ children }: { children: React.ReactNode }) {
  const [{ nome, email, foto }, { verificado }] = await Promise.all([buscarPerfil(), buscarPassos()]);
  return (
    <div className="app">
      <main className="conteudo">
        {/* No laptop, a logo e as configurações já estão no menu lateral. */}
        <div className="topo topo-app so-embaixo">
          <Link href="/" aria-label="Devora, ir para Hoje"><Logo largura={128} /></Link>
          <Botao href="/configuracoes" variante="icone" aria-label="Configurações"><Icone nome="configuracoes" /></Botao>
        </div>
        {children}
      </main>
      <SemInternet />
      <Menu nome={nome || email} foto={foto} verificado={verificado} />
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

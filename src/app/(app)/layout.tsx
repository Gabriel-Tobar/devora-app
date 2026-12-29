import Link from "next/link";
import { Suspense } from "react";
import { Botao } from "@/componentes/Botao";
import { Carregamento } from "@/componentes/Carregamento";
import { Icone } from "@/componentes/Icones";
import { LinkPerfil } from "@/componentes/LinkPerfil";
import { Logo } from "@/componentes/Logo";
import { Recados } from "@/componentes/Recados";
import { SemInternet } from "@/componentes/SemInternet";
import { Menu } from "@/componentes/Menu";
import { buscarPerfil } from "@/lib/livros/dados";
import { descreverSelos } from "@/lib/selos-dados";
import { entrarHoje, verSelo } from "./ganhos-acoes";

async function Protegido({ children }: { children: React.ReactNode }) {
  const { id, nome, email, foto, xp, ganho, fundador, selosNovos } = await buscarPerfil();
  const novos = selosNovos.length ? await descreverSelos(selosNovos) : [];
  return (
    <div className="app">
      <main className="conteudo">
        {/* No laptop, a logo, as configurações e o perfil já estão no menu lateral. */}
        <div className="topo topo-app so-embaixo">
          <Link href="/" aria-label="Devora, ir para Hoje"><Logo largura={128} /></Link>
          <div className="topo-conta">
            <Botao href="/configuracoes" variante="icone" aria-label="Configurações"><Icone nome="configuracoes" /></Botao>
            <LinkPerfil nome={nome || email} foto={foto} />
          </div>
        </div>
        <Recados conta={{ id, xp, ganho, novos }} aoEntrar={entrarHoje} aoVerSelo={verSelo}>{children}</Recados>
      </main>
      <SemInternet />
      <Menu nome={nome || email} foto={foto} xp={xp} fundador={fundador} />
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

import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/componentes/Avatar";
import { Botao } from "@/componentes/Botao";
import { Icone } from "@/componentes/Icones";
import { Logo } from "@/componentes/Logo";
import { lerPreferencias } from "@/lib/leitor";
import { buscarPerfil } from "@/lib/livros/dados";
import { sair } from "../perfil/acoes";
import { AjustesLeitor } from "./AjustesLeitor";

export const metadata: Metadata = { title: "Configurações" };

export default async function PaginaConfiguracoes() {
  const { nome, email, foto, preferencias } = await buscarPerfil();
  return (
    <div className="secoes estreito">
      <header className="topo">
        <Botao href="/perfil" variante="icone" className="so-embaixo" aria-label="Voltar para o perfil"><Icone nome="voltar" /></Botao>
        <div className="topo-titulo"><h1>Configurações</h1></div>
      </header>
      <Link href="/perfil" className="cartao conta">
        <Avatar nome={nome || email} foto={foto} tamanho={56} />
        <span><strong>{nome || "Sem nome"}</strong><span className="secundario">Trocar foto e nome</span></span>
      </Link>
      <AjustesLeitor inicial={lerPreferencias(preferencias)} />
      <section className="cartao pilha">
        <h2>Acesso</h2>
        <p className="secundario">Perdeu um aparelho ou entrou em um que não é seu? Encerre todas as sessões, inclusive esta.</p>
        <form action={sair.bind(null, "global")}><Botao variante="contorno" type="submit">Sair de todos os aparelhos</Botao></form>
      </section>
      <footer><Logo largura={96} /></footer>
    </div>
  );
}

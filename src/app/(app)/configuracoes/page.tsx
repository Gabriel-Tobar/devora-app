import Link from "next/link";
import { Avatar } from "@/componentes/Avatar";
import { Botao } from "@/componentes/Botao";
import { Icone } from "@/componentes/Icones";
import { Instalar } from "@/componentes/Instalar";
import { Logo } from "@/componentes/Logo";
import { Medalha } from "@/componentes/Elo";
import { Pato } from "@/componentes/Selo";
import { linkDoWhatsApp } from "@/lib/contato";
import { lerElo } from "@/lib/elos";
import { lerPreferencias } from "@/lib/leitor";
import { buscarPerfil } from "@/lib/livros/dados";
import { sair } from "../perfil/acoes";
import { AjustesLeitor } from "./AjustesLeitor";


export default async function PaginaConfiguracoes() {
  const { nome, email, foto, preferencias, xp, fundador } = await buscarPerfil();
  const whatsapp = linkDoWhatsApp();
  return (
    <div className="secoes estreito">
      <header className="topo">
        <Botao href="/perfil" variante="icone" className="so-embaixo" aria-label="Voltar para o perfil"><Icone nome="voltar" /></Botao>
        <div className="topo-titulo"><h1>Configurações</h1></div>
      </header>
      <Link href="/perfil" className="cartao conta">
        <Avatar nome={nome || email} foto={foto} tamanho={56} />
        <span><strong className="nome-elo">{nome || "Sem nome"}<Medalha elo={lerElo(xp).elo} nome />{fundador && <Pato tamanho={22} nome />}</strong><span className="secundario">Trocar foto e nome</span></span>
      </Link>
      <AjustesLeitor inicial={lerPreferencias(preferencias)} />
      <Instalar />
      {whatsapp && (
        <section className="cartao pilha">
          <h2>Achou um problema?</h2>
          <p className="secundario">Conte pelo WhatsApp. A mensagem já vai começada: é só dizer o que aconteceu.</p>
          <div className="linha"><Botao href={whatsapp} target="_blank" rel="noopener noreferrer" prefetch={false}><Icone nome="comentar" tamanho={20} />Avisar pelo WhatsApp</Botao></div>
        </section>
      )}
      <section className="cartao pilha">
        <h2>Acesso</h2>
        <p className="secundario">Perdeu um aparelho ou entrou em um que não é seu? Encerre todas as sessões, inclusive esta.</p>
        <form action={sair.bind(null, "global")}><Botao variante="contorno" type="submit">Sair de todos os aparelhos</Botao></form>
      </section>
      <footer className="creditos">
        <Logo largura={96} />
        <p>© 2026 Devora. Todos os direitos reservados.</p>
        <p className="secundario">Os livros e as capas pertencem aos seus autores e editoras. Capas das dicas: Open Library.</p>
        <p><Link href="/termos" className="link">Termos e privacidade</Link></p>
        <p><strong>Created by Gabriel Tobar</strong></p>
      </footer>
    </div>
  );
}

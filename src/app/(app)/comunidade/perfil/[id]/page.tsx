import { notFound } from "next/navigation";
import { Avatar } from "@/componentes/Avatar";
import { Botao } from "@/componentes/Botao";
import { Elo } from "@/componentes/Elo";
import { Icone } from "@/componentes/Icones";
import { Fundador, GradeSelos } from "@/componentes/Selo";
import { buscarPessoa, favoritosDe, lerFeed } from "@/lib/comunidade/dados";
import { desdeQuando } from "@/lib/comunidade/regras";
import { ehUuid } from "@/lib/livros/regras";
import { selosDe } from "@/lib/selos-dados";
import { Favoritos } from "../../../Favoritos";
import { Feed } from "../../Feed";

export default async function PaginaPessoa({ params }: PageProps<"/comunidade/perfil/[id]">) {
  const { id } = await params;
  if (!ehUuid(id)) notFound();
  const [p, feed, favoritos, selos] = await Promise.all([buscarPessoa(id), lerFeed({ p_autor: id }), favoritosDe(id), selosDe(id)]);
  if (!p) notFound();
  const dono = p.eu ? undefined : p.nome;
  const numeros = [[p.devorados, p.devorados === 1 ? "livro devorado" : "livros devorados"], [selos.length, selos.length === 1 ? "selo" : "selos"], [p.publicacoes, p.publicacoes === 1 ? "publicação" : "publicações"]] as const;
  return (
    <div className="pilha estreito">
      <header className="topo">
        <Botao href="/comunidade" variante="icone" aria-label="Voltar para a comunidade"><Icone nome="voltar" /></Botao>
        {p.eu && <Botao href="/perfil" variante="neutro">Editar perfil</Botao>}
      </header>
      <section className="cartao sobre">
        <Avatar nome={p.nome} foto={p.foto} tamanho={112} />
        <div><h1>{p.nome}</h1><p className="secundario">@{p.arroba}</p></div>
        <div className="sobre-selos"><Elo xp={p.xp} dono={dono} />{p.fundador && <Fundador dono={dono} completo />}</div>
        <p className={p.bio ? "sobre-bio" : "sobre-bio secundario"}>{p.bio || (p.eu ? "Sua bio está vazia. Conte o que você gosta de ler." : "Ainda não escreveu uma bio.")}</p>
        <dl className="sobre-numeros">{numeros.map(([n, nome]) => <div key={nome}><dt>{nome}</dt><dd>{n.toLocaleString("pt-BR")}</dd></div>)}</dl>
        <p className="secundario sobre-dados">Na Devora desde {desdeQuando(p.desde)}</p>
      </section>
      <h2>Favoritos</h2>
      {favoritos.length ? <Favoritos livros={favoritos} /> : <p className="cartao secundario">{p.eu ? "Toque no coração de um livro para ele aparecer aqui." : "Nenhum favorito ainda."}</p>}
      <h2>Selos</h2>
      {selos.length ? <div className="cartao"><GradeSelos selos={selos} dono={dono} /></div> : <p className="cartao secundario">{p.eu ? "Os selos que você ganhar aparecem aqui." : "Nenhum selo ainda."}</p>}
      <h2>Publicações</h2>
      {feed.posts.length ? <Feed {...feed} autor={id} /> : <p className="cartao secundario">{p.eu ? "O que você publicar aparece aqui." : "Nada publicado ainda."}</p>}
    </div>
  );
}

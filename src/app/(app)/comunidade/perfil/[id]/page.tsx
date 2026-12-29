import { notFound } from "next/navigation";
import { Avatar } from "@/componentes/Avatar";
import { Botao } from "@/componentes/Botao";
import { Elo } from "@/componentes/Elo";
import { Icone } from "@/componentes/Icones";
import { buscarPessoa, lerFeed } from "@/lib/comunidade/dados";
import { desdeQuando, plural } from "@/lib/comunidade/regras";
import { ehUuid } from "@/lib/livros/regras";
import { Feed } from "../../Feed";

export default async function PaginaPessoa({ params }: PageProps<"/comunidade/perfil/[id]">) {
  const { id } = await params;
  if (!ehUuid(id)) notFound();
  const [p, feed] = await Promise.all([buscarPessoa(id), lerFeed({ p_autor: id })]);
  if (!p) notFound();
  return (
    <div className="pilha estreito">
      <header className="topo">
        <Botao href="/comunidade" variante="icone" aria-label="Voltar para a comunidade"><Icone nome="voltar" /></Botao>
        {p.eu && <Botao href="/perfil" variante="neutro">Editar perfil</Botao>}
      </header>
      <section className="cartao sobre">
        <Avatar nome={p.nome} foto={p.foto} tamanho={112} />
        <div><h1>{p.nome}</h1><p className="secundario">@{p.arroba}</p></div>
        <Elo xp={p.xp} dono={p.eu ? undefined : p.nome} />
        <p className={p.bio ? "sobre-bio" : "sobre-bio secundario"}>{p.bio || (p.eu ? "Sua bio está vazia. Conte o que você gosta de ler." : "Ainda não escreveu uma bio.")}</p>
        <p className="secundario sobre-dados"><span>{plural(p.publicacoes, "publicação", "publicações")}</span><span>Na Devora desde {desdeQuando(p.desde)}</span></p>
      </section>
      <h2>Publicações</h2>
      {feed.posts.length ? <Feed {...feed} autor={id} /> : <p className="cartao secundario">{p.eu ? "O que você publicar aparece aqui." : "Nada publicado ainda."}</p>}
    </div>
  );
}

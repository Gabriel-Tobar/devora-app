import { notFound } from "next/navigation";
import { Botao } from "@/componentes/Botao";
import { Icone } from "@/componentes/Icones";
import { lerFeed } from "@/lib/comunidade/dados";
import { plural } from "@/lib/comunidade/regras";
import { ehUuid } from "@/lib/livros/regras";
import { Compor } from "../Compor";
import { Publicacao } from "../Publicacao";

export default async function PaginaPublicacao({ params }: PageProps<"/comunidade/[id]">) {
  const { id } = await params;
  if (!ehUuid(id)) notFound();
  const [{ posts: [post] }, respostas] = await Promise.all([
    lerFeed({ p_post: id, p_limite: 1 }), lerFeed({ p_respostas_de: id, p_limite: 199 })]);
  if (!post) notFound();
  return (
    <div className="pilha estreito">
      <header className="topo">
        <Botao href={post.respostaA ? `/comunidade/${post.respostaA}` : "/comunidade"} variante="icone" aria-label={post.respostaA ? "Voltar para a conversa" : "Voltar para a comunidade"}><Icone nome="voltar" /></Botao>
        <div className="topo-titulo"><h1>Conversa</h1></div>
      </header>
      <Publicacao post={post} aberta />
      <Compor respostaA={id} />
      {respostas.posts.length > 0 && (
        <section className="pilha">
          <h2>{plural(post.respostas, "comentário", "comentários")}</h2>
          <ul className="feed">{respostas.posts.map((p) => <li key={p.id}><Publicacao post={p} /></li>)}</ul>
        </section>
      )}
    </div>
  );
}

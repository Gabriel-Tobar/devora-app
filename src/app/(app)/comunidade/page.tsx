import Link from "next/link";
import { Botao } from "@/componentes/Botao";
import { listarPessoas, lerFeed } from "@/lib/comunidade/dados";
import { cortarTrecho, nomePublico } from "@/lib/comunidade/regras";
import { buscarPerfil, listarLivros } from "@/lib/livros/dados";
import { ehUuid } from "@/lib/livros/regras";
import { exigirConta } from "@/lib/supabase/servidor";
import { Compor } from "./Compor";
import { Feed } from "./Feed";
import { CartaoPessoa } from "./Pessoas";

export default async function PaginaComunidade({ searchParams }: PageProps<"/comunidade">) {
  const { grifo: idGrifo, livro: idLivro } = await searchParams;
  const { supabase } = await exigirConta();
  const [perfil, livros, feed, { pessoas, total }, marcado] = await Promise.all([
    buscarPerfil(), listarLivros(), lerFeed(), listarPessoas(),
    typeof idGrifo === "string" && ehUuid(idGrifo) ? supabase.from("highlights").select("id, texto, book_id").eq("id", idGrifo).maybeSingle() : null]);
  const grifo = marcado?.data;
  const livroInicial = livros.find((l) => l.id === idLivro)?.id;
  const outras = pessoas.filter((p) => !p.eu);

  return (
    <div className="comunidade">
      <header className="comunidade-topo">
        <h1>Comunidade</h1>
        <p className="secundario">Além de devorar, nós compartilhamos.</p>
      </header>
      <aside className="cartao pessoas" aria-labelledby="titulo-pessoas">
        <div className="topo">
          <h2 id="titulo-pessoas">Perfis sugeridos</h2>
          <Link href="/comunidade/perfis" className="ver-todos">Ver todos ({total})</Link>
        </div>
        {outras.length ? <ul className="pessoas-lista">{outras.slice(0, 30).map((p) => <li key={p.id}><CartaoPessoa p={p} /></li>)}</ul>
          : <p className="secundario">Você é a primeira pessoa por aqui. Quem criar conta aparece nesta lista.</p>}
      </aside>
      <div className="comunidade-feed">
        <Compor key={grifo?.id ?? livroInicial ?? ""} nome={nomePublico(perfil.nome)} foto={perfil.foto} livros={livros.map((l) => ({ id: l.id, titulo: l.titulo }))} livroInicial={livroInicial}
          grifo={grifo ? { id: grifo.id, texto: cortarTrecho(grifo.texto), livro: livros.find((l) => l.id === grifo.book_id)?.titulo ?? "" } : null} />
        {!perfil.bio && (
          <div className="cartao convite">
            <span><strong>Conte quem você é</strong><span className="secundario">Uma bio curta ajuda as pessoas a encontrarem leituras em comum.</span></span>
            <Botao href="/perfil" variante="contorno">Escrever bio</Botao>
          </div>
        )}
        {feed.posts.length ? <Feed {...feed} /> : (
          <div className="cartao vazio">
            <h2>Dê a primeira mordida na conversa</h2>
            <p className="secundario">Conte o que está lendo, marque um livro da sua estante ou compartilhe uma frase que você grifou.</p>
          </div>
        )}
      </div>
    </div>
  );
}

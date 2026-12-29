import { buscarPessoas, lerFeed, listarPessoas } from "@/lib/comunidade/dados";
import { cortarTrecho } from "@/lib/comunidade/regras";
import { listarLivros } from "@/lib/livros/dados";
import { ehUuid } from "@/lib/livros/regras";
import { exigirConta } from "@/lib/supabase/servidor";
import { Busca } from "./Busca";
import { Compor } from "./Compor";
import { Feed } from "./Feed";
import { CartaoPessoa } from "./Pessoas";

async function Resultados({ busca }: { busca: string }) {
  const [pessoas, feed] = await Promise.all([buscarPessoas(busca), lerFeed({ p_busca: busca })]);
  if (!pessoas.length && !feed.posts.length) {
    return (
      <div className="cartao vazio" role="status">
        <h2>Nada com “{busca}”</h2>
        <p className="secundario">Tente o nome de alguém, o @ ou uma palavra da publicação.</p>
      </div>
    );
  }
  return (
    <>
      {pessoas.length > 0 && <section className="cartao achados" aria-labelledby="titulo-achados"><h2 id="titulo-achados">Pessoas</h2><ul>{pessoas.slice(0, 20).map((p) => <li key={p.id}><CartaoPessoa p={p} /></li>)}</ul></section>}
      {feed.posts.length > 0 && <><h2>Publicações</h2><Feed key={busca} {...feed} busca={busca} /></>}
    </>
  );
}

async function Conversas({ idGrifo, idLivro }: { idGrifo: unknown; idLivro: unknown }) {
  const { supabase } = await exigirConta();
  const [livros, feed, marcado] = await Promise.all([listarLivros(), lerFeed(),
    typeof idGrifo === "string" && ehUuid(idGrifo) ? supabase.from("highlights").select("id, texto, book_id").eq("id", idGrifo).maybeSingle() : null]);
  const grifo = marcado?.data, livroInicial = livros.find((l) => l.id === idLivro)?.id;
  return (
    <>
      <Compor key={grifo?.id ?? livroInicial ?? ""} livroInicial={livroInicial}
        grifo={grifo ? { id: grifo.id, texto: cortarTrecho(grifo.texto), livro: livros.find((l) => l.id === grifo.book_id)?.titulo ?? "" } : null} />
      {feed.posts.length ? <Feed {...feed} /> : (
        <div className="cartao vazio">
          <h2>Dê a primeira mordida na conversa</h2>
          <p className="secundario">Conte o que está lendo, marque um livro da sua estante ou compartilhe uma frase que você grifou.</p>
        </div>
      )}
    </>
  );
}

export default async function PaginaComunidade({ searchParams }: PageProps<"/comunidade">) {
  const { grifo, livro, busca: b } = await searchParams;
  const busca = typeof b === "string" ? b.trim().slice(0, 80) : "";
  const outras = (await listarPessoas()).filter((p) => !p.eu);
  return (
    <div className={busca ? "comunidade buscando" : "comunidade"}>
      <header className="comunidade-topo">
        <h1>Comunidade</h1>
        <p className="secundario">Além de devorar, nós compartilhamos.</p>
      </header>
      <aside className="comunidade-lado" aria-label="Busca e perfis">
        <Busca inicial={busca} />
        <section className="cartao pessoas" aria-labelledby="titulo-pessoas">
          <h2 id="titulo-pessoas">Perfis sugeridos</h2>
          {outras.length ? <ul className="pessoas-lista">{outras.map((p) => <li key={p.id}><CartaoPessoa p={p} /></li>)}</ul>
            : <p className="secundario">Você é a primeira pessoa por aqui. Quem criar conta aparece nesta lista.</p>}
        </section>
      </aside>
      <div className="comunidade-feed">{busca ? <Resultados busca={busca} /> : <Conversas idGrifo={grifo} idLivro={livro} />}</div>
    </div>
  );
}

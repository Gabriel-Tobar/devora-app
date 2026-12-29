import Link from "next/link";
import { Botao } from "@/componentes/Botao";
import { Capa, corDaCapa } from "@/componentes/Capa";
import { buscarPerfil, listarLivros, listarPastas, propsCapa } from "@/lib/livros/dados";
import { contar, ehFixa } from "@/lib/livros/regras";
import { GradeLivros } from "../GradeLivros";
import { ArrastarLivros } from "./ArrastarLivros";
import { NovaPasta } from "./NovaPasta";


export default async function PaginaEstante({ searchParams }: PageProps<"/estante">) {
  const [livros, pastas, { fixas }, { nova }] = await Promise.all([listarLivros(), listarPastas(), buscarPerfil(), searchParams]);
  const lista = [
    { ...fixas.todos, livros: livros.filter((l) => l.arquivo_path) },
    ...pastas.map((p) => ({ id: p.id, nome: p.nome, vazia: "Pasta vazia", oculta: false, livros: livros.filter((l) => l.folder_id === p.id) })),
    { ...fixas["quero-ler"], livros: livros.filter((l) => !l.arquivo_path) },
  ].filter((p) => !p.oculta);
  // Sem "Todos os livros", a lista de baixo mostra tudo: nenhum livro fica sem caminho.
  const tudo = fixas.todos.oculta;
  return (
    <ArrastarLivros pastas={pastas.map(({ id, nome }) => ({ id, nome }))}>
      <NovaPasta key={String(nova)} aberta={nova === "1"} />
      {lista.length > 0 && <ul className="pastas">
        {lista.map((p) => (
          <li key={p.id}>
            <Link href={`/estante/${p.id}`} className="pasta" draggable={false} data-pasta={ehFixa(p.id) ? undefined : p.id}>
              <span className="pasta-capas" aria-hidden="true">
                {p.livros.slice(0, 3).map((l) => <Capa key={l.id} {...propsCapa(l)} lido={corDaCapa(l.status, l.progresso)} />)}
                {!p.livros.length && [0, 1, 2].map((i) => <span key={i} className="capa capa-vazia" />)}
              </span>
              <span className="pasta-nome"><strong>{p.nome}</strong><span>{p.livros.length ? contar(p.livros.length, "livro", "livros") : p.vazia}</span></span>
            </Link>
          </li>
        ))}
      </ul>}
      <section>
        <h2>{tudo ? "Seus livros" : "Chegaram há pouco"}</h2>
        {livros.length > 0 && pastas.length > 0 && <p className="secundario">Segure um livro e arraste para uma pasta.</p>}
        {livros.length ? <GradeLivros livros={tudo ? livros : livros.slice(0, 6)} /> : (
          <div className="cartao vazio">
            <h3>Sua estante está esperando</h3>
            <p className="secundario">Escolha um arquivo do aparelho. O Devora preenche capa, título e autor, e você só confere.</p>
            <Botao href="/adicionar">Adicionar livro</Botao>
          </div>
        )}
      </section>
    </ArrastarLivros>
  );
}

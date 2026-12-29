import type { Metadata } from "next";
import Link from "next/link";
import { Botao } from "@/componentes/Botao";
import { Capa, corDaCapa } from "@/componentes/Capa";
import { listarLivros, listarPastas, propsCapa } from "@/lib/livros/dados";
import { contar } from "@/lib/livros/regras";
import { GradeLivros } from "../GradeLivros";
import { NovaPasta } from "./NovaPasta";

export const metadata: Metadata = { title: "Estante" };

export default async function PaginaEstante({ searchParams }: PageProps<"/estante">) {
  const [livros, pastas, { nova }] = await Promise.all([listarLivros(), listarPastas(), searchParams]);
  const lista = [
    { id: "todos", nome: "Todos os livros", vazia: "Tudo o que você adicionar", livros: livros.filter((l) => l.arquivo_path) },
    ...pastas.map((p) => ({ id: p.id, nome: p.nome, vazia: "Pasta vazia", livros: livros.filter((l) => l.folder_id === p.id) })),
    { id: "quero-ler", nome: "Quero ler", vazia: "Livros ainda sem arquivo", livros: livros.filter((l) => !l.arquivo_path) },
  ];
  return (
    <div className="secoes">
      <NovaPasta key={String(nova)} aberta={nova === "1"} />
      <ul className="pastas">
        {lista.map((p) => (
          <li key={p.id}>
            <Link href={`/estante/${p.id}`} className="pasta">
              <span className="pasta-capas" aria-hidden="true">
                {p.livros.slice(0, 3).map((l) => <Capa key={l.id} {...propsCapa(l)} lido={corDaCapa(l.status, l.progresso)} />)}
                {!p.livros.length && [0, 1, 2].map((i) => <span key={i} className="capa capa-vazia" />)}
              </span>
              <span className="pasta-nome"><strong>{p.nome}</strong><span>{p.livros.length ? contar(p.livros.length, "livro", "livros") : p.vazia}</span></span>
            </Link>
          </li>
        ))}
      </ul>
      <section>
        <h2>Chegaram há pouco</h2>
        {livros.length ? <GradeLivros livros={livros.slice(0, 6)} /> : (
          <div className="cartao vazio">
            <h3>Sua estante está esperando</h3>
            <p className="secundario">Escolha um arquivo do aparelho. O Devora preenche capa, título e autor, e você só confere.</p>
            <Botao href="/adicionar">Adicionar livro</Botao>
          </div>
        )}
      </section>
    </div>
  );
}

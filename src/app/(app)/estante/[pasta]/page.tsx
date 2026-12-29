import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Botao } from "@/componentes/Botao";
import { Icone } from "@/componentes/Icones";
import { listarLivros, listarPastas } from "@/lib/livros/dados";
import { contar } from "@/lib/livros/regras";
import { Confirmar } from "../../Confirmar";
import { GradeLivros } from "../../GradeLivros";
import { apagarPasta } from "../../livros-acoes";

export const metadata: Metadata = { title: "Pasta" };

export default async function PaginaPasta({ params }: PageProps<"/estante/[pasta]">) {
  const { pasta: id } = await params;
  const [livros, pastas] = await Promise.all([listarLivros(), listarPastas()]);
  const propria = pastas.find((p) => p.id === id);
  const nome = id === "todos" ? "Todos os livros" : id === "quero-ler" ? "Quero ler" : propria?.nome;
  if (!nome) notFound();
  const dentro = livros.filter((l) => (id === "todos" ? l.arquivo_path : id === "quero-ler" ? !l.arquivo_path : l.folder_id === id));
  const adicionar = propria ? `/adicionar?pasta=${id}` : "/adicionar";

  return (
    <div className="secoes">
      <header className="topo">
        <Botao href="/estante" variante="icone" aria-label="Voltar para a estante"><Icone nome="voltar" /></Botao>
        <div className="topo-titulo"><h1>{nome}</h1><p className="secundario">{contar(dentro.length, "livro", "livros")}</p></div>
        <Botao href={adicionar} variante="icone" aria-label="Adicionar livro nesta pasta"><Icone nome="adicionar" /></Botao>
      </header>
      {dentro.length ? <GradeLivros livros={dentro} /> : (
        <div className="cartao vazio">
          <h2>Nada por aqui ainda</h2>
          <p className="secundario">{id === "quero-ler" ? "Aqui ficam os livros que você quer ler e ainda não têm arquivo." : "Adicione um livro e ele já entra nesta pasta."}</p>
          {id !== "quero-ler" && <Botao href={adicionar}>Adicionar livro</Botao>}
        </div>
      )}
      {propria && (
        <div><Confirmar botao="Apagar pasta" pergunta={`Apagar a pasta ${propria.nome}? Os livros continuam na estante.`} acao={apagarPasta.bind(null, propria.id)} /></div>
      )}
    </div>
  );
}

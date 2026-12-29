import { notFound } from "next/navigation";
import { Botao } from "@/componentes/Botao";
import { Icone } from "@/componentes/Icones";
import { buscarPerfil, listarLivros, listarPastas } from "@/lib/livros/dados";
import { contar, ehFixa } from "@/lib/livros/regras";
import { Confirmar } from "../../Confirmar";
import { GradeLivros } from "../../GradeLivros";
import { ArrastarLivros } from "../ArrastarLivros";
import { apagarPasta } from "../../livros-acoes";


export default async function PaginaPasta({ params }: PageProps<"/estante/[pasta]">) {
  const { pasta: id } = await params;
  const [livros, pastas, { fixas }] = await Promise.all([listarLivros(), listarPastas(), buscarPerfil()]);
  const propria = pastas.find((p) => p.id === id);
  const nome = ehFixa(id) ? fixas[id].nome : propria?.nome;
  if (!nome) notFound();
  const dentro = livros.filter((l) => (id === "todos" ? l.arquivo_path : id === "quero-ler" ? !l.arquivo_path : l.folder_id === id));
  const adicionar = propria ? `/adicionar?pasta=${id}` : "/adicionar";

  return (
    <ArrastarLivros pastas={pastas.map(({ id, nome }) => ({ id, nome }))}>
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
      <div className="linha">
        <Botao href="/estante/pastas" variante="contorno">Editar pastas</Botao>
        <Confirmar botao="Apagar pasta" pergunta={`Apagar a pasta ${nome}? Os livros continuam na estante.`} acao={apagarPasta.bind(null, id, true)} />
      </div>
    </ArrastarLivros>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Barra } from "@/componentes/Barra";
import { Botao } from "@/componentes/Botao";
import { Capa } from "@/componentes/Capa";
import { Icone } from "@/componentes/Icones";
import { buscarLivro, propsCapa } from "@/lib/livros/dados";
import { abreNoLeitor, ehUuid, STATUS } from "@/lib/livros/regras";
import { exigirConta } from "@/lib/supabase/servidor";
import { Anotar, Nota, Terminar } from "./Interacoes";

export const metadata: Metadata = { title: "Livro" };

export default async function PaginaLivro({ params }: PageProps<"/livro/[id]">) {
  const { id } = await params;
  if (!ehUuid(id)) notFound();
  const { supabase } = await exigirConta();
  const [livro, notas] = await Promise.all([
    buscarLivro(id), supabase.from("notes").select("id, texto, pagina").eq("book_id", id).order("created_at", { ascending: false })]);
  if (!livro) notFound();
  const le = abreNoLeitor(livro.formato);

  return (
    <div className="secoes estreito">
      <header className="topo">
        <Botao href="/estante" variante="icone" aria-label="Voltar para a estante"><Icone nome="voltar" /></Botao>
        <Botao href={`/livro/${id}/editar`} variante="icone" aria-label="Editar livro"><Icone nome="mais" /></Botao>
      </header>
      <div className="livro-cabeca">
        <Capa {...propsCapa(livro)} />
        <div>
          <h1>{livro.titulo}</h1>
          <p className="livro-autor">{livro.autor}</p>
          <p className="secundario">{[livro.genero, livro.formato?.toUpperCase()].filter(Boolean).join(", ")}</p>
          {livro.etiquetas.length > 0 && <ul className="etiquetas">{livro.etiquetas.map((e) => <li key={e}>{e}</li>)}</ul>}
        </div>
      </div>
      <div className="pilha">
        <div className="topo">
          <strong>{livro.status === "devorando" ? `${Math.round(livro.progresso)}% lido` : STATUS[livro.status]}</strong>
          {livro.paginas && <span className="secundario">Página {livro.pagina_atual} de {livro.paginas}</span>}
        </div>
        <Barra valor={livro.progresso} rotulo="Progresso da leitura" />
        <div className="linha linha-igual">
          {livro.arquivo_path ? (le ? <Botao href={`/livro/${id}/ler`}>{livro.status === "devorando" && livro.posicao ? "Continuar lendo" : "Ler agora"}</Botao> : <Botao disabled>Ler agora</Botao>) : <Botao href={`/adicionar?livro=${id}`}>Adicionar arquivo</Botao>}
          {livro.status !== "devorado" && <Terminar id={id} />}
        </div>
        {livro.arquivo_path && !le && <p className="secundario">O leitor ainda não abre {livro.formato?.toUpperCase()}. Seu arquivo está guardado.</p>}
      </div>
      <div className="topo"><h2>Sua nota</h2><Nota id={id} nota={livro.nota} /></div>
      <section>
        <h2>Anotações</h2>
        <Anotar id={id} pagina={livro.pagina_atual} />
        {Boolean(notas.data?.length) && (
          <ul className="anotacoes">
            {notas.data!.map((n) => <li key={n.id}><span className="secundario">{n.pagina ? `pág. ${n.pagina}` : "geral"}</span><p>{n.texto}</p></li>)}
          </ul>
        )}
      </section>
    </div>
  );
}

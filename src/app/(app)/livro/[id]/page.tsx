import { notFound } from "next/navigation";
import { Barra } from "@/componentes/Barra";
import { Botao } from "@/componentes/Botao";
import { Capa } from "@/componentes/Capa";
import { Icone } from "@/componentes/Icones";
import { ondeConseguir } from "@/lib/dicas/onde";
import { buscarLivro, propsCapa } from "@/lib/livros/dados";
import { abreNoLeitor, ehUuid, STATUS } from "@/lib/livros/regras";
import { exigirConta } from "@/lib/supabase/servidor";
import { Confirmar } from "../../Confirmar";
import { removerTrecho } from "../../livros-acoes";
import { Anotar, Favoritar, MudarLeitura, Nota } from "./Interacoes";


export default async function PaginaLivro({ params }: PageProps<"/livro/[id]">) {
  const { id } = await params;
  if (!ehUuid(id)) notFound();
  const { supabase } = await exigirConta();
  const [livro, grifos, notas] = await Promise.all([
    buscarLivro(id), supabase.from("highlights").select("id, texto, cor, pagina").eq("book_id", id).order("created_at", { ascending: false }),
    supabase.from("notes").select("id, texto, pagina").eq("book_id", id).order("created_at", { ascending: false })]);
  if (!livro) notFound();
  const onde = livro.arquivo_path ? null : ondeConseguir(livro.titulo, livro.autor);
  const le = abreNoLeitor(livro.formato);

  return (
    <div className="secoes estreito">
      <header className="topo">
        <Botao href="/estante" variante="icone" aria-label="Voltar para a estante"><Icone nome="voltar" /></Botao>
        <div className="linha">
          <Favoritar id={id} favorito={Boolean(livro.favorito_em)} />
          <Botao href={`/livro/${id}/editar`} variante="icone" aria-label="Editar livro"><Icone nome="mais" /></Botao>
        </div>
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
      {onde && (
        <section className="cartao pilha" aria-label="Conseguir o livro">
          <h2>Para ler agora</h2>
          <p>{onde.gratis
            ? "Este livro é de domínio público. Baixe de graça, em português, no Project Gutenberg: escolha o formato EPUB."
            : "Este livro tem direitos autorais, então o caminho é a loja. Se o arquivo vier com proteção (DRM), ele só abre no app da loja."}</p>
          <p className="secundario">Com o arquivo no aparelho, volte e adicione aqui.</p>
          <Botao href={onde.url} target="_blank" rel="noopener noreferrer" prefetch={false} largo>{onde.gratis ? "Baixar livro grátis" : "Baixar livro na loja"}</Botao>
          <Botao href={`/adicionar?livro=${id}`} variante="contorno" largo>Adicionar arquivo</Botao>
        </section>
      )}
      <div className="pilha">
        <div className="topo">
          <strong>{livro.status === "devorando" ? `${Math.round(livro.progresso)}% lido` : STATUS[livro.status]}</strong>
          {livro.paginas && <span className="secundario">Página {livro.pagina_atual} de {livro.paginas}</span>}
        </div>
        <Barra valor={livro.progresso} rotulo="Progresso da leitura" />
        <div className="linha linha-igual">
          {livro.arquivo_path ? (le ? <Botao href={`/livro/${id}/ler`}>{livro.status === "devorando" && livro.posicao ? "Continuar lendo" : "Ler agora"}</Botao> : <Botao disabled>Ler agora</Botao>) : null}
          <MudarLeitura id={id} terminado={livro.status === "devorado"} />
          <Botao href={`/comunidade?livro=${id}`} variante="contorno">Falar sobre este livro</Botao>
        </div>
        {livro.arquivo_path && !le && <p className="secundario">O leitor ainda não abre {livro.formato?.toUpperCase()}. Seu arquivo está guardado.</p>}
      </div>
      <div className="topo"><h2>Sua nota</h2><Nota id={id} nota={livro.nota} /></div>
      {Boolean(grifos.data?.length) && (
        <section>
          <h2>Grifos</h2>
          <ul className="grifos">
            {grifos.data!.map((g) => (
              <li key={g.id} className="cartao trecho-item">
                <p className="trecho trecho-texto"><mark style={{ background: g.cor }}>{g.texto}</mark></p>
                <div className="trecho-pe">
                  {g.pagina ? <span className="secundario">pág. {g.pagina}</span> : null}
                  <Botao href={`/comunidade?grifo=${g.id}`} variante="contorno" aria-label={`Compartilhar grifo: ${g.texto.slice(0, 40)}`}>Compartilhar</Botao>
                  <Confirmar botao="Remover" rotulo={`Remover grifo: ${g.texto.slice(0, 40)}`} verbo={["Remover", "Removendo"]}
                    pergunta="Remover este grifo? Ele também some do livro." acao={removerTrecho.bind(null, "grifo", g.id)} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h2>Anotações</h2>
        <Anotar id={id} pagina={livro.pagina_atual} />
        {Boolean(notas.data?.length) && (
          <ul className="anotacoes">
            {notas.data!.map((n) => <li key={n.id}><span className="secundario">{n.pagina ? `pág. ${n.pagina}` : "geral"}</span><div><p>{n.texto}</p>
              <Confirmar botao="Remover" rotulo={`Remover anotação: ${n.texto.slice(0, 40)}`} verbo={["Remover", "Removendo"]} pergunta="Remover esta anotação?" acao={removerTrecho.bind(null, "anotacao", n.id)} /></div></li>)}
          </ul>
        )}
      </section>
    </div>
  );
}

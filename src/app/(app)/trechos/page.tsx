import Link from "next/link";
import { Botao } from "@/componentes/Botao";
import { listarLivros } from "@/lib/livros/dados";
import { exigirConta } from "@/lib/supabase/servidor";
import { Confirmar } from "../Confirmar";
import { removerTrecho } from "../livros-acoes";

const FILTROS = [["tudo", "Tudo"], ["grifos", "Grifos"], ["anotacoes", "Anotações"]] as const;

export default async function PaginaTrechos({ searchParams }: PageProps<"/trechos">) {
  const { ver } = await searchParams;
  const filtro = FILTROS.find(([f]) => f === ver)?.[0] ?? "tudo";
  const { supabase } = await exigirConta();
  const [livros, grifos, notas] = await Promise.all([
    listarLivros(),
    supabase.from("highlights").select("id, texto, cor, pagina, book_id, created_at"),
    supabase.from("notes").select("id, texto, pagina, book_id, created_at")]);
  if (grifos.error || notas.error) throw new Error("Não foi possível carregar os trechos.");
  const itens = [
    ...(filtro === "anotacoes" ? [] : grifos.data),
    ...(filtro === "grifos" ? [] : notas.data.map((n) => ({ ...n, cor: null }))),
  ].sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <div className="secoes">
      <header><h1>Trechos</h1><p className="secundario">Tudo o que você grifou e anotou, de todos os livros.</p></header>
      <div className="linha" role="group" aria-label="Filtrar">
        {FILTROS.map(([f, nome]) => (
          <Botao key={f} href={f === "tudo" ? "/trechos" : `/trechos?ver=${f}`} variante="neutro" aria-current={f === filtro ? "page" : undefined}>{nome}</Botao>
        ))}
      </div>
      {itens.length ? (
        <ul className="trechos">
          {itens.map((t) => (
            <li key={t.id} className="cartao trecho-item"><Link href={`/livro/${t.book_id}`} className="trecho">
              <span className="trecho-texto">{t.cor ? <mark style={{ background: t.cor }}>{t.texto}</mark> : t.texto}</span>
              <span className="secundario">{livros.find((l) => l.id === t.book_id)?.titulo}{t.pagina ? `, pág. ${t.pagina}` : ""}</span>
            </Link>
              <Confirmar botao="Remover" rotulo={`Remover ${t.cor ? "grifo" : "anotação"}: ${t.texto.slice(0, 40)}`} verbo={["Remover", "Removendo"]}
                pergunta={t.cor ? "Remover este grifo? Ele também some do livro." : "Remover esta anotação?"}
                acao={removerTrecho.bind(null, t.cor ? "grifo" : "anotacao", t.id)} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="cartao vazio">
          <h2>{filtro === "grifos" ? "Nenhum grifo ainda" : "Guarde o que marcou você"}</h2>
          <p className="secundario">{filtro === "grifos" ? "Abra um livro, segure uma frase e escolha uma cor." : "Abra um livro da estante e escreva uma anotação. Ela aparece aqui com o número da página."}</p>
          <Botao href="/estante">Ir para a estante</Botao>
        </div>
      )}
    </div>
  );
}

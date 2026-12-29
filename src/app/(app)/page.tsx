import Link from "next/link";
import { Barra } from "@/componentes/Barra";
import { Botao } from "@/componentes/Botao";
import { Capa } from "@/componentes/Capa";
import { CartaoElo } from "@/componentes/Elo";
import { Icone } from "@/componentes/Icones";
import { Prateleira } from "@/componentes/Prateleira";
import { DesenhoSelo } from "@/componentes/Selo";
import { lerFeedSePuder } from "@/lib/comunidade/dados";
import { CATALOGO, DICAS_DE_LEITURA } from "@/lib/dicas/catalogo";
import { escolherIndicacao, hojeEmSaoPaulo, sorte } from "@/lib/dicas/escolha";
import { tempoDeLeitura } from "@/lib/leitura/conta";
import { buscarPassos, buscarPerfil, listarLivros, propsCapa } from "@/lib/livros/dados";
import { abreNoLeitor } from "@/lib/livros/regras";
import { eventoDaVez, seloDoEvento } from "@/lib/selos";
import { listarEventos } from "@/lib/selos-dados";
import { exigirConta } from "@/lib/supabase/servidor";
import { GradeLivros } from "./GradeLivros";
import { NaComunidade } from "./NaComunidade";
import { ProximaMordida } from "./ProximaMordida";

export default async function PaginaHoje() {
  const { supabase } = await exigirConta();
  const [livros, passos, perfil, notas, respostas, grifos, conversas, paraMim, eventos] = await Promise.all([
    listarLivros(), buscarPassos(), buscarPerfil(),
    supabase.from("notes").select("id, texto, pagina, book_id").order("created_at", { ascending: false }).limit(12),
    supabase.from("recommendations").select("titulo, resposta").order("respondida_em", { ascending: false }),
    supabase.from("highlights").select("texto, pagina, book_id").order("created_at", { ascending: false }).limit(200),
    lerFeedSePuder({ p_limite: 3 }), lerFeedSePuder({ p_para_mim: true, p_limite: 2 }), listarEventos(),
  ]);
  const lendo = livros.filter((l) => l.status === "devorando")
    .sort((a, b) => (b.iniciado_em ?? "").localeCompare(a.iniciado_em ?? ""));
  const fila = livros.filter((l) => l.status === "fila");
  const atual = lendo[0];
  const paginas = livros.reduce((n, l) => n + l.pagina_atual, 0);

  const dia = hojeEmSaoPaulo();
  const { mordida } = escolherIndicacao(CATALOGO, livros, respostas.data ?? [], `${dia}|${perfil.id}`);
  const dica = DICAS_DE_LEITURA[Math.floor(Date.parse(dia) / 86_400_000) % DICAS_DE_LEITURA.length];
  // Grifos e anotações de um livro que acabou de ser excluído não aparecem.
  const naEstante = (n: { book_id: string }) => livros.some((l) => l.id === n.book_id);
  const meusGrifos = grifos.data?.filter(naEstante) ?? [], anotacoes = notas.data?.filter(naEstante).slice(0, 3) ?? [];
  const relembrar = meusGrifos.length ? meusGrifos[Math.floor(sorte(`${dia}|${perfil.id}`) * meusGrifos.length)] : null;
  const faltam = atual?.paginas ? atual.paginas - atual.pagina_atual : 0;

  const evento = eventoDaVez(eventos, dia, perfil.selos), selo = evento && seloDoEvento(evento, dia);
  const irAoEvento = evento?.acao === "publicar" ? "/comunidade" : evento?.acao === "ler" && atual?.arquivo_path && abreNoLeitor(atual.formato) ? `/livro/${atual.id}/ler` : "/estante";

  const numeros = [
    [livros.length, "na estante"], [lendo.length, "devorando"],
    [livros.filter((l) => l.status === "devorado").length, livros.filter((l) => l.status === "devorado").length === 1 ? "devorado" : "devorados"],
    [paginas, "páginas lidas"],
  ] as const;

  return (
    <div className="secoes">
      <h1 className="so-leitor">Hoje</h1>
      {atual ? (
        <section className="cartao cartao-laranja atual">
          <Capa {...propsCapa(atual)} />
          <div className="atual-texto">
            <p>Devorando agora</p>
            <h2 className="titulo-grande">{atual.titulo}</h2>
            <p className="atual-pagina">{atual.paginas ? `Página ${atual.pagina_atual} de ${atual.paginas}` : `${Math.round(atual.progresso)}% lido`}{faltam > 0 && <span> · faltam cerca de {tempoDeLeitura(faltam)}</span>}</p>
            <Barra valor={atual.progresso} rotulo={`Progresso de ${atual.titulo}`} sobre="laranja" />
          </div>
          {atual.arquivo_path && abreNoLeitor(atual.formato)
            ? <Botao href={`/livro/${atual.id}/ler`} variante="claro" largo>Continuar lendo</Botao>
            : <Botao href={`/livro/${atual.id}`} variante="claro" largo>Abrir livro</Botao>}
        </section>
      ) : (
        <section className="cartao cartao-laranja proximo">
          <div className="proximo-texto">
            <div>
              <h2 className="titulo-grande">Qual vai ser o próximo?</h2>
              <p>{fila.length ? "Escolha um livro da fila e comece a devorar." : "Adicione um livro e ele aparece aqui, com a página em que você parou."}</p>
            </div>
            <div className="linha">
              <Botao href={fila.length ? "/estante" : "/adicionar"} variante="claro">{fila.length ? "Ir para a estante" : "Adicionar livro"}</Botao>
            </div>
          </div>
          <Prateleira fila={fila} />
        </section>
      )}

      <section className="painel-hoje" aria-label="Seu painel">
        <CartaoElo xp={perfil.xp} />
        <dl className="numeros">
          {numeros.map(([n, nome]) => <div key={nome} className="cartao"><dt>{nome}</dt><dd>{n.toLocaleString("pt-BR")}</dd></div>)}
        </dl>
      </section>

      {selo && (
        <Link href={irAoEvento} className="cartao evento">
          <DesenhoSelo selo={selo} tamanho={64} />
          <span><strong>{selo.nome}</strong><span>{selo.como}</span><span className="secundario">{selo.quando}. Vale um selo.</span></span>
          <Icone nome="avancar" tamanho={20} />
        </Link>
      )}

      <section>
        <h2>Próxima mordida</h2>
        <div className="mordidas">
          {mordida ? <ProximaMordida key={mordida.indicacao.titulo} {...mordida} /> : (
            <div className="cartao pilha mordida-fim">
              <h3>Você já viu todas as dicas</h3>
              <p>Respondeu a lista inteira da Devora. Que fôlego!</p>
              <div className="linha"><Botao href="/adicionar">Adicionar livro</Botao></div>
            </div>
          )}
          <div className="mordidas-lado">
            <aside className="cartao cartao-laranja dica" aria-label="Dica do dia"><strong>Dica do dia</strong><p>{dica}</p></aside>
            {relembrar && (
              <Link href={`/livro/${relembrar.book_id}`} className="cartao trecho">
                <strong>Para relembrar</strong>
                <span className="trecho-texto">{relembrar.texto}</span>
                <span className="secundario">{livros.find((l) => l.id === relembrar.book_id)?.titulo}{relembrar.pagina ? `, pág. ${relembrar.pagina}` : ""}</span>
              </Link>
            )}
          </div>
        </div>
      </section>

      <section>
        <div className="topo"><h2>Na fila</h2>{fila.length > 0 && <Botao href="/estante/todos" variante="texto">Ver lista</Botao>}</div>
        {fila.length ? <GradeLivros livros={fila.slice(0, 6)} /> : (
          <p className="cartao secundario">Os livros que você ainda vai começar ficam aqui.</p>
        )}
      </section>

      <NaComunidade conversas={conversas} paraMim={paraMim ?? []} />

      {passos.length > 0 && (
        <section>
          <h2>Primeiros passos</h2>
          <ol className="passos">
            {passos.map((p) => (
              <li key={p.nome}>
                <Link href={p.href} className={p.feito ? "cartao passo feito" : "cartao passo"}>
                  <span className="passo-marca" aria-hidden="true">{p.feito && <svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>}</span>
                  <span><strong>{p.nome}</strong><span className="secundario">{p.feito ? "Feito" : p.ajuda}</span></span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section>
        <h2>Últimas anotações</h2>
        {anotacoes.length ? (
          <ul className="trechos">
            {anotacoes.map((n) => (
              <li key={n.id}><Link href={`/livro/${n.book_id}`} className="cartao trecho">
                <span className="trecho-texto">{n.texto}</span>
                <span className="secundario">{livros.find((l) => l.id === n.book_id)?.titulo}{n.pagina ? `, pág. ${n.pagina}` : ""}</span>
              </Link></li>
            ))}
          </ul>
        ) : <p className="cartao secundario">O que você anotar na tela de um livro aparece aqui.</p>}
      </section>
    </div>
  );
}

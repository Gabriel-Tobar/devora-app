import Link from "next/link";
import { Avatar } from "@/componentes/Avatar";
import { Botao } from "@/componentes/Botao";
import { Medalha } from "@/componentes/Elo";
import { Icone } from "@/componentes/Icones";
import { Pato } from "@/componentes/Selo";
import type { PostNaTela } from "@/lib/comunidade/dados";
import { plural } from "@/lib/comunidade/regras";
import { lerElo } from "@/lib/elos";

const resumo = (p: PostNaTela) => p.texto || (p.trecho ? `“${p.trecho}”` : p.imagem ? "Publicou uma imagem" : p.link ? "Publicou um link" : p.livro?.titulo);

function Conversa({ p, motivo }: { p: PostNaTela; motivo?: string }) {
  return (
    <Link href={`/comunidade/${p.id}`} className="cartao conversa">
      <Avatar nome={p.autor.nome} foto={p.autor.foto} tamanho={40} />
      <span className="conversa-texto">
        <span className="conversa-topo"><strong>{p.meu ? "Você" : p.autor.nome}</strong><Medalha elo={lerElo(p.autor.xp).elo} tamanho={18} nome />{p.autor.fundador && <Pato tamanho={20} nome />}<span className="secundario">{p.quando}</span></span>
        {motivo && <span className="secundario">{motivo}</span>}
        <span className="conversa-frase">{resumo(p)}</span>
        {!motivo && <span className="secundario conversa-pe"><Icone nome="curtir" tamanho={16} /><span aria-label={plural(p.curtidas, "curtida", "curtidas")}>{p.curtidas}</span><Icone nome="comentar" tamanho={16} /><span aria-label={plural(p.respostas, "comentário", "comentários")}>{p.respostas}</span></span>}
      </span>
    </Link>
  );
}

/** Resumo da comunidade em Hoje: quem falou com a pessoa e as últimas publicações. `null` quando não deu para carregar. */
export function NaComunidade({ conversas, paraMim }: { conversas: PostNaTela[] | null; paraMim: PostNaTela[] }) {
  const jaVistas = new Set(paraMim.map((p) => p.id));
  const ultimas = (conversas ?? []).filter((p) => !jaVistas.has(p.id)).slice(0, 4 - paraMim.length);
  return (
    <section>
      <div className="topo"><h2>Na comunidade</h2><Botao href="/comunidade" variante="texto">Ver tudo</Botao></div>
      {ultimas.length + paraMim.length ? (
        <ul className="conversas">
          {paraMim.map((p) => <li key={p.id}><Conversa p={p} motivo={p.respostaA ? "Comentou na sua conversa" : "Marcou você"} /></li>)}
          {ultimas.map((p) => <li key={p.id}><Conversa p={p} /></li>)}
        </ul>
      ) : (
        <div className="cartao convite">
          {conversas
            ? <span><strong>Ninguém falou ainda</strong><span className="secundario">Conte o que você está lendo e comece a conversa.</span></span>
            : <span><strong>As conversas não carregaram</strong><span className="secundario">Tente de novo daqui a pouco.</span></span>}
          <Botao href="/comunidade" variante="contorno">{conversas ? "Publicar" : "Abrir comunidade"}</Botao>
        </div>
      )}
    </section>
  );
}

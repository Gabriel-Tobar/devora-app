import Link from "next/link";
import { Avatar } from "@/componentes/Avatar";
import { Botao } from "@/componentes/Botao";
import { Medalha } from "@/componentes/Elo";
import { Pato } from "@/componentes/Selo";
import { lerClassificacao, type Classificado } from "@/lib/comunidade/dados";
import { lerElo, pontos } from "@/lib/elos";
import { Atualizar } from "./Atualizar";

const POR_VEZ = 100;

function Degrau({ p, lugar }: { p?: Classificado; lugar: number }) {
  const miolo = (
    <>
      {p ? <Avatar nome={p.nome} foto={p.foto} tamanho={lugar === 1 ? 88 : 68} /> : <span className="degrau-vago" style={{ width: lugar === 1 ? 88 : 68, height: lugar === 1 ? 88 : 68 }} />}
      <strong className="degrau-nome">{p ? (p.eu ? "Você" : p.nome) : "Lugar vago"}</strong>
      {p && <span className="degrau-elo"><Medalha elo={lerElo(p.xp).elo} tamanho={18} nome />{lerElo(p.xp).elo.nome}{p.fundador && <Pato tamanho={20} nome />}</span>}
      <span className="degrau-base"><span className="degrau-lugar">{p?.lugar ?? lugar}º</span>{p && <span>{pontos(p.xp)} XP</span>}</span>
    </>
  );
  return (
    <li className={`degrau degrau-${lugar}`}>
      {p ? <Link href={`/comunidade/perfil/${p.id}`} aria-label={`${p.lugar}º lugar, ${p.nome}, ${pontos(p.xp)} XP`}>{miolo}</Link> : <div aria-hidden="true">{miolo}</div>}
    </li>
  );
}

function Linha({ p }: { p: Classificado }) {
  const { elo } = lerElo(p.xp);
  return (
    <Link href={`/comunidade/perfil/${p.id}`} className={p.eu ? "classificado classificado-eu" : "classificado"} aria-current={p.eu ? "true" : undefined}>
      <span className="classificado-lugar">{p.lugar}º</span>
      <Avatar nome={p.nome} foto={p.foto} tamanho={44} />
      <span className="classificado-nome"><strong>{p.nome}{p.fundador && <Pato tamanho={20} nome />}</strong><span className="secundario">{p.eu ? "Você" : `@${p.arroba}`}</span></span>
      <span className="classificado-elo" style={{ background: elo.fundo }}><Medalha elo={elo} tamanho={18} /><span>{elo.nome}</span></span>
      <span className="classificado-xp"><strong>{pontos(p.xp)}</strong> XP</span>
    </Link>
  );
}

export default async function PaginaClassificacao({ searchParams }: PageProps<"/classificacao">) {
  const { ver, ate } = await searchParams;
  const soMeuElo = ver === "elo";
  const limite = Math.min(Math.max(Math.trunc(Number(ate)) || POR_VEZ, POR_VEZ), 1000);
  const { lista, total, eu, meuLugar } = await lerClassificacao(soMeuElo, limite);
  const { elo, proximo, falta } = lerElo(eu.xp);
  const abas = [["Geral", "/classificacao", !soMeuElo], [`Elo ${elo.nome}`, "/classificacao?ver=elo", soMeuElo]] as const;
  const podio = [lista[1], lista[0], lista[2]], resto = lista.slice(3);
  const hora = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).format(new Date());

  return (
    <div className="pilha classificacao">
      <header className="topo">
        <div><h1>Classificação</h1><p className="secundario">Todo mundo, por XP.</p></div>
        <Atualizar hora={hora} />
      </header>
      <section className="cartao meu-lugar" style={{ "--fundo": elo.fundo } as React.CSSProperties} aria-label="Seu lugar">
        <Medalha elo={elo} tamanho={56} />
        <p><strong>Você está em {meuLugar.geral}º no geral</strong><span>e em {meuLugar.elo}º no elo {elo.nome}, com {pontos(eu.xp)} XP. {proximo ? `Faltam ${pontos(falta)} para ${proximo.nome}.` : "Não há elo acima do seu."}</span></p>
      </section>
      <nav className="abas" aria-label="Qual classificação">
        {abas.map(([nome, href, ativa]) => <Link key={href} href={href} replace scroll={false} aria-current={ativa ? "page" : undefined}>{nome}</Link>)}
      </nav>
      <ol className="podio" aria-label="Primeiros lugares">{podio.map((p, i) => <Degrau key={i} p={p} lugar={[2, 1, 3][i]} />)}</ol>
      {resto.length > 0 && <ol className="cartao classificados" start={4}>{resto.map((p) => <li key={p.id}><Linha p={p} /></li>)}</ol>}
      {!lista.some((p) => p.eu) && <div className="cartao classificados"><Linha p={{ ...eu, lugar: soMeuElo ? meuLugar.elo : meuLugar.geral }} /></div>}
      {total > limite && limite < 1000 && <Botao href={`/classificacao?${soMeuElo ? "ver=elo&" : ""}ate=${limite + POR_VEZ}`} replace scroll={false} variante="contorno" largo>Ver mais</Botao>}
      <p className="secundario classificacao-pe">{total === 1 ? "Só você por aqui, por enquanto." : `${pontos(total)} pessoas ${soMeuElo ? `no elo ${elo.nome}` : "na classificação"}.`} Quem empata divide o lugar.</p>
    </div>
  );
}

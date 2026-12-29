"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Avatar } from "./Avatar";
import { Botao } from "./Botao";
import { Medalha } from "./Elo";
import { Icone, type NomeIcone } from "./Icones";
import { Logo } from "./Logo";
import { Pato } from "./Selo";
import { lerElo } from "@/lib/elos";

type Aba = { rota: string; nome: string; icone: NomeIcone; filhas?: string };

const ABAS: Aba[] = [
  { rota: "/", nome: "Hoje", icone: "hoje" },
  { rota: "/estante", nome: "Estante", icone: "estante", filhas: "/livro" },
  { rota: "/adicionar", nome: "Adicionar", icone: "adicionar" },
  { rota: "/comunidade", nome: "Comunidade", icone: "comunidade" },
  { rota: "/classificacao", nome: "Classificação", icone: "classificacao" },
];

/** Embaixo e só com ícones no celular e no tablet; aberta na lateral no laptop. */
export function Menu({ nome, foto, xp, fundador }: { nome: string; foto: string | null; xp: number; fundador: boolean }) {
  const atual = usePathname();
  // O item acende no clique, sem esperar a tela chegar.
  const [indo, setIndo] = useState<{ de: string; para: string } | null>(null);
  const caminho = indo?.de === atual ? indo.para : atual;
  const dentro = (r: string) => caminho === r || caminho.startsWith(`${r}/`);
  const ativa = (a: Aba) => (a.rota === "/" ? caminho === "/" : dentro(a.rota) || (a.filhas ? dentro(a.filhas) : false));

  const item = (a: Aba, className = "") => (
    // A classificação muda a toda hora: não vale guardar a tela pronta.
    <Botao key={a.rota} href={a.rota} prefetch={a.rota === "/classificacao" ? null : true} variante="icone"
      onClick={(e: React.MouseEvent) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey) setIndo({ de: atual, para: a.rota }); }} className={className} aria-label={a.nome}
      aria-current={ativa(a) ? "page" : undefined}>
      <Icone nome={a.icone} />
      <span className="menu-nome">{a.nome}</span>
    </Botao>
  );

  return (
    <nav className="menu" aria-label="Principal">
      <Link href="/" className="menu-logo so-laptop" aria-label="Devora, ir para Hoje"><Logo largura={150} /></Link>
      {ABAS.map((a) => item(a))}
      <div className="menu-pe so-laptop">
        {item({ rota: "/configuracoes", nome: "Configurações", icone: "configuracoes" })}
        <Link href="/perfil" className="menu-conta" aria-label={`Perfil, ${nome}`} aria-current={dentro("/perfil") ? "page" : undefined}>
          <Avatar nome={nome} foto={foto} tamanho={40} />
          <span className="menu-conta-nome"><span>{nome}</span><span className="secundario">Ver perfil</span></span>
          <span className="menu-conta-selos"><Medalha elo={lerElo(xp).elo} tamanho={22} />{fundador && <Pato tamanho={22} />}</span>
        </Link>
      </div>
    </nav>
  );
}

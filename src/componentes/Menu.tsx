"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Avatar } from "./Avatar";
import { Botao } from "./Botao";
import { Icone, type NomeIcone } from "./Icones";
import { Logo } from "./Logo";
import { Selo } from "./Selo";

type Aba = { rota: string; nome: string; icone: NomeIcone; filhas?: string };

// Quarta aba: trocar "Trechos" por "Ritmo" é mudar esta linha e a pasta da rota.
const ABAS: Aba[] = [
  { rota: "/", nome: "Hoje", icone: "hoje" },
  { rota: "/estante", nome: "Estante", icone: "estante", filhas: "/livro" },
  { rota: "/adicionar", nome: "Adicionar", icone: "adicionar" },
  { rota: "/trechos", nome: "Trechos", icone: "trechos" },
  { rota: "/perfil", nome: "Perfil", icone: "perfil" },
];

/** Embaixo e só com ícones no celular e no tablet; aberta na lateral no laptop. */
export function Menu({ nome, foto, verificado }: { nome: string; foto: string | null; verificado: boolean }) {
  const atual = usePathname();
  // O item acende no clique, sem esperar a tela chegar.
  const [indo, setIndo] = useState<{ de: string; para: string } | null>(null);
  const caminho = indo?.de === atual ? indo.para : atual;
  const dentro = (r: string) => caminho === r || caminho.startsWith(`${r}/`);
  const ativa = (a: Aba) => (a.rota === "/" ? caminho === "/" : dentro(a.rota) || (a.filhas ? dentro(a.filhas) : false));

  const item = (a: Aba, className = "") => (
    <Botao key={a.rota} href={a.rota} prefetch variante="icone"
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
        <Link href="/perfil" className="menu-conta">
          <Avatar nome={nome} foto={foto} tamanho={40} /><span className="menu-conta-nome">{nome}</span>{verificado && <Selo />}
        </Link>
      </div>
    </nav>
  );
}

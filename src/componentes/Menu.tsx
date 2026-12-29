"use client";

import { usePathname } from "next/navigation";
import { Botao } from "./Botao";
import { Icone, type NomeIcone } from "./Icones";
import { FormaMordida } from "./Logo";

// Quarta aba: trocar "Trechos" por "Ritmo" é mudar esta linha e a pasta da rota.
const ABAS: { rota: string; nome: string; icone: NomeIcone }[] = [
  { rota: "/", nome: "Hoje", icone: "hoje" },
  { rota: "/estante", nome: "Estante", icone: "estante" },
  { rota: "/adicionar", nome: "Adicionar", icone: "adicionar" },
  { rota: "/trechos", nome: "Trechos", icone: "trechos" },
  { rota: "/perfil", nome: "Perfil", icone: "perfil" },
];

export function Menu() {
  const caminho = usePathname();
  return (
    <nav className="menu" aria-label="Principal">
      <span className="menu-logo"><FormaMordida largura={32} /></span>
      {ABAS.map(({ rota, nome, icone }) => {
        const ativa = rota === "/" ? caminho === "/" : caminho === rota || caminho.startsWith(`${rota}/`);
        return (
          <Botao key={rota} href={rota} variante="icone" aria-label={nome} title={nome}
            aria-current={ativa ? "page" : undefined}>
            <Icone nome={icone} />
          </Botao>
        );
      })}
    </nav>
  );
}

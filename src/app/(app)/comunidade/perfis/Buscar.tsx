"use client";

import { useState } from "react";
import { Campo } from "@/componentes/Campo";
import type { Pessoa } from "@/lib/comunidade/dados";
import { CartaoPessoa } from "../Pessoas";

const simples = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function Buscar({ pessoas }: { pessoas: Pessoa[] }) {
  const [busca, setBusca] = useState("");
  const achadas = pessoas.filter((p) => simples(`${p.nome} ${p.bio}`).includes(simples(busca.trim())));
  return (
    <>
      <Campo rotulo="Buscar por nome ou bio" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} />
      <p className="so-leitor" role="status">{achadas.length} encontrados</p>
      {achadas.length ? <ul className="perfis">{achadas.map((p) => <li key={p.id} className="cartao"><CartaoPessoa p={p} /></li>)}</ul>
        : <p className="cartao secundario">Ninguém com “{busca}”.</p>}
    </>
  );
}

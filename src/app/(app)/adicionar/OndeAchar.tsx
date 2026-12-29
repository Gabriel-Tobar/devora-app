"use client";

import { useState } from "react";
import { Icone } from "@/componentes/Icones";
import type { Gratis } from "@/lib/dicas/onde";
import { FONTES } from "@/lib/dicas/fontes";
import { normalizar } from "@/lib/dicas/escolha";

const FORA = { target: "_blank", rel: "noopener noreferrer" };

/** Para quem ainda não tem o arquivo: procura em acervos livres, biblioteca e loja. Só caminhos legais. */
export function OndeAchar({ gratis, titulo = "" }: { gratis: Gratis[]; titulo?: string }) {
  const [busca, setBusca] = useState(titulo);
  const b = busca.trim(), n = normalizar(b);
  const achados = n.length < 3 ? [] : gratis.filter((g) => normalizar(`${g.titulo} ${g.autor}`).includes(n)).slice(0, 4);
  return (
    <section className="cartao pilha achar">
      <div><h2>Ainda não tem o arquivo?</h2><p className="secundario">Escreva o título e abra um destes lugares. Todos são legais, e a maioria é de graça.</p></div>
      <form role="search" className="busca" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); }}>
        <Icone nome="busca" tamanho={20} />
        <input type="search" enterKeyHint="search" aria-label="Título ou autor" placeholder="Título ou autor" value={busca} maxLength={120} onChange={(e) => setBusca(e.target.value)} />
        {busca && <button type="button" aria-label="Limpar" onClick={() => setBusca("")}><Icone nome="fechar" tamanho={18} /></button>}
      </form>
      <ul className="fontes">
        {achados.map((g) => (
          <li key={g.url}><a href={g.url} className="fonte fonte-achada" {...FORA}><span><strong>{g.titulo}</strong><span>{g.autor}</span></span><span className="fonte-tipo">Baixar grátis</span></a></li>
        ))}
        {FONTES.map((f) => (
          <li key={f.nome}><a href={f.url(b)} className="fonte" aria-label={b ? `Procurar ${b} em ${f.nome}` : `Abrir ${f.nome}`} {...FORA}>
            <span><strong>{f.nome}</strong><span className="secundario">{f.oque}</span></span><span className="fonte-tipo">{f.tipo}</span></a></li>
        ))}
      </ul>
      <p className="secundario">Baixou? Volte aqui e toque em Escolher arquivo.</p>
    </section>
  );
}

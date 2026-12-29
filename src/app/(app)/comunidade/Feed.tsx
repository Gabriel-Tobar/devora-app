"use client";

import { useState, useTransition } from "react";
import { Botao } from "@/componentes/Botao";
import type { PostNaTela } from "@/lib/comunidade/dados";
import { maisPosts } from "./acoes";
import { Publicacao } from "./Publicacao";

export function Feed({ posts, temMais, autor }: { posts: PostNaTela[]; temMais: boolean; autor?: string }) {
  const [antigos, setAntigos] = useState<{ posts: PostNaTela[]; temMais: boolean } | null>(null);
  const [apagados, setApagados] = useState<string[]>([]);
  const [erro, setErro] = useState(false);
  const [buscando, iniciar] = useTransition();
  const novos = new Set(posts.map((p) => p.id));
  const todos = [...posts, ...(antigos?.posts.filter((p) => !novos.has(p.id)) ?? [])].filter((p) => !apagados.includes(p.id));

  const buscar = () => iniciar(async () => {
    setErro(false);
    try {
      const r = await maisPosts(todos.at(-1)!.data, autor);
      setAntigos((a) => ({ posts: [...(a?.posts ?? []), ...r.posts], temMais: r.temMais }));
    } catch { setErro(true); }
  });

  return (
    <>
      <ul className="feed">{todos.map((p) => <li key={p.id}><Publicacao post={p} aoApagar={(id) => setApagados((a) => [...a, id])} /></li>)}</ul>
      {erro && <p className="aviso" role="alert">Não deu para buscar. Confira a conexão.</p>}
      {(antigos?.temMais ?? temMais) && todos.length > 0 && <Botao variante="contorno" largo disabled={buscando} onClick={buscar}>{buscando ? "Buscando" : "Ver mais"}</Botao>}
    </>
  );
}

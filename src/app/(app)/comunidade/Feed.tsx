"use client";

import { useState, useTransition } from "react";
import { Botao } from "@/componentes/Botao";
import type { PostNaTela } from "@/lib/comunidade/dados";
import { maisPosts } from "./acoes";
import { Publicacao } from "./Publicacao";

export function Feed({ posts, temMais, autor, busca }: { posts: PostNaTela[]; temMais: boolean; autor?: string; busca?: string }) {
  const [antigos, setAntigos] = useState<{ posts: PostNaTela[]; temMais: boolean } | null>(null);
  const [apagados, setApagados] = useState<string[]>([]);
  const [erro, setErro] = useState(false);
  const [buscando, iniciar] = useTransition();
  const novos = new Set(posts.map((p) => p.id));
  const todos = [...posts, ...(antigos?.posts.filter((p) => !novos.has(p.id)) ?? [])].filter((p) => !apagados.includes(p.id));

  const buscar = () => iniciar(async () => {
    setErro(false);
    try {
      const r = await maisPosts(todos.at(-1)!.data, autor, busca);
      setAntigos((a) => ({ posts: [...(a?.posts ?? []), ...r.posts], temMais: r.temMais }));
    } catch { setErro(true); }
  });
  // As que vieram por "Ver mais" não são atualizadas pelo servidor: a mudança entra aqui.
  const trocar = (novo: PostNaTela) => setAntigos((a) => a && { ...a, posts: a.posts.map((p) => (p.id === novo.id ? novo : p)) });

  return (
    <>
      <ul className="feed">{todos.map((p) => <li key={p.id}><Publicacao post={p} aoMudar={trocar} aoApagar={(id) => setApagados((a) => [...a, id])} /></li>)}</ul>
      {erro && <p className="aviso" role="alert">Não deu para buscar. Confira a conexão.</p>}
      {(antigos?.temMais ?? temMais) && todos.length > 0 && <Botao variante="contorno" largo disabled={buscando} onClick={buscar}>{buscando ? "Buscando" : "Ver mais"}</Botao>}
    </>
  );
}

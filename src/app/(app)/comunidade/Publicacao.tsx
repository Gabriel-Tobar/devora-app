"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Avatar } from "@/componentes/Avatar";
import { Botao } from "@/componentes/Botao";
import { Capa } from "@/componentes/Capa";
import { Icone } from "@/componentes/Icones";
import { Selo } from "@/componentes/Selo";
import type { PostNaTela } from "@/lib/comunidade/dados";
import { plural } from "@/lib/comunidade/regras";
import { apagarPost, curtir } from "./acoes";

export function Publicacao({ post, aberta = false, aoApagar }: { post: PostNaTela; aberta?: boolean; aoApagar?: (id: string) => void }) {
  // Muda na hora. O valor local vale até o servidor mandar outro.
  const [vista, setVista] = useState({ curti: post.curti, curtidas: post.curtidas });
  const [base, setBase] = useState(post);
  const [confirmar, setConfirmar] = useState(false);
  const [erro, setErro] = useState<string>();
  const [curtindo, iniciarCurtida] = useTransition();
  const [apagando, iniciar] = useTransition();
  if (base !== post) { setBase(post); if (!curtindo) setVista({ curti: post.curti, curtidas: post.curtidas }); }

  const alternar = () => {
    if (curtindo) return;
    const antes = vista, nova = { curti: !vista.curti, curtidas: vista.curtidas + (vista.curti ? -1 : 1) };
    setVista(nova);
    setErro(undefined);
    iniciarCurtida(async () => {
      const r = await curtir(post.id, nova.curti).catch(() => ({ erro: "Sem conexão. Tente de novo." }));
      if (r.erro) { setVista(antes); setErro(r.erro); }
    });
  };
  const apagar = () => iniciar(async () => {
    const r = await apagarPost(post.id, aberta);
    if (r?.erro) setErro(r.erro); else aoApagar?.(post.id);
  });

  const perfil = `/comunidade/perfil/${post.autor.id}`, endereco = `/comunidade/${post.id}`;
  return (
    <article className={aberta ? "cartao post post-aberto" : "cartao post"} aria-label={`Publicação de ${post.autor.nome}`}>
      <Link href={perfil} className="post-foto" aria-hidden="true" tabIndex={-1}><Avatar nome={post.autor.nome} foto={post.autor.foto} tamanho={44} /></Link>
      <header className="post-topo">
        <Link href={perfil} className="post-nome"><strong>{post.autor.nome}</strong>{post.autor.verificado && <Selo tamanho={18} />}</Link>
        <Link href={endereco} className="secundario post-quando"><time dateTime={post.data}>{post.quando}</time></Link>
      </header>
      <div className="post-corpo">
        {post.texto && <p className="post-texto">{post.texto}</p>}
        {post.trecho && <blockquote className="citacao">{post.trecho}</blockquote>}
        {post.livro && (
          <div className="post-livro">
            <Capa titulo={post.livro.titulo} autor={post.livro.autor} modelo={post.livro.modelo} imagem={post.livro.imagem} />
            <span><strong>{post.livro.titulo}</strong><span className="secundario">{post.livro.autor}</span></span>
          </div>
        )}
        {confirmar ? (
          <div className="post-confirmar" role="alertdialog" aria-label="Apagar esta publicação?">
            <span>Apagar esta publicação?{post.respostas > 0 && " As respostas também somem."}</span>
            <div className="linha">
              <Botao disabled={apagando} onClick={apagar}>{apagando ? "Apagando" : "Apagar"}</Botao>
              <Botao variante="contorno" autoFocus onClick={() => setConfirmar(false)}>Cancelar</Botao>
            </div>
          </div>
        ) : (
          <div className="post-acoes">
            <button type="button" className="acao curtir" aria-pressed={vista.curti} aria-label={`Curtir, ${plural(vista.curtidas, "curtida", "curtidas")}`} onClick={alternar}>
              <Icone nome="curtir" tamanho={22} cheio={vista.curti} />{vista.curtidas > 0 && <span>{vista.curtidas}</span>}
            </button>
            <Link href={endereco} className="acao" aria-label={`Responder, ${plural(post.respostas, "resposta", "respostas")}`}>
              <Icone nome="comentar" tamanho={22} />{post.respostas > 0 && <span>{post.respostas}</span>}
            </Link>
            {post.meu && <button type="button" className="acao acao-fim" aria-label="Apagar publicação" onClick={() => setConfirmar(true)}><Icone nome="lixeira" tamanho={20} /></button>}
          </div>
        )}
        {erro && <p className="aviso" role="alert">{erro}</p>}
      </div>
    </article>
  );
}

"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { Avatar } from "@/componentes/Avatar";
import { Botao } from "@/componentes/Botao";
import { Capa } from "@/componentes/Capa";
import { Elo } from "@/componentes/Elo";
import { Icone } from "@/componentes/Icones";
import { MenuPontos } from "@/componentes/MenuPontos";
import { useRecado } from "@/componentes/Recados";
import { Fundador } from "@/componentes/Selo";
import type { PostNaTela } from "@/lib/comunidade/dados";
import { linkCurto, plural, separar } from "@/lib/comunidade/regras";
import { apagarPost, curtir, mudarPrivado } from "./acoes";
import { Compor } from "./Compor";
import { Desempenho } from "./Desempenho";
import { useVista } from "./vistas";

const FORA = { target: "_blank", rel: "noopener noreferrer nofollow" };

/** Texto com os endereços e os @ virando links. */
export function TextoDoPost({ texto, pessoas }: Pick<PostNaTela, "texto" | "pessoas">) {
  return separar(texto, pessoas).map((p, i) =>
    p.tipo === "pessoa" ? <Link key={i} href={`/comunidade/perfil/${p.destino}`} className="mencao">{p.valor}</Link>
      : p.tipo === "link" ? <a key={i} href={p.destino} className="mencao" {...FORA}>{linkCurto(p.valor)}</a> : p.valor);
}

type Props = { post: PostNaTela; aberta?: boolean; aoApagar?: (id: string) => void; aoMudar?: (p: PostNaTela) => void };

export function Publicacao({ post, aberta = false, aoApagar, aoMudar }: Props) {
  // Muda na hora. O valor local vale até o servidor mandar outro.
  const [vista, setVista] = useState({ curti: post.curti, curtidas: post.curtidas });
  const [base, setBase] = useState(post);
  const [modo, setModo] = useState<"ver" | "editar" | "excluir">("ver");
  const [numeros, setNumeros] = useState(false);
  const caixa = useRef<HTMLElement>(null);
  useVista(caixa, post.id, !post.meu, aberta);
  const [erro, setErro] = useState<string>();
  const [curtindo, iniciarCurtida] = useTransition();
  const [ocupado, iniciar] = useTransition();
  const recado = useRecado();
  if (base !== post) { setBase(post); if (!curtindo) setVista({ curti: post.curti, curtidas: post.curtidas }); }

  const semConexao = { erro: "Sem conexão. Tente de novo." };
  const alternar = () => {
    if (curtindo) return;
    const antes = vista, nova = { curti: !vista.curti, curtidas: vista.curtidas + (vista.curti ? -1 : 1) };
    setVista(nova);
    setErro(undefined);
    iniciarCurtida(async () => {
      const r = await curtir(post.id, nova.curti).catch(() => semConexao);
      if (r.erro) { setVista(antes); setErro(r.erro); }
    });
  };
  const apagar = () => iniciar(async () => {
    const r = await apagarPost(post.id, aberta);
    if (r?.erro) return setErro(r.erro);
    aoApagar?.(post.id);
    recado({ texto: "Publicação excluída." });
  });
  const esconder = () => iniciar(async () => {
    const r = await mudarPrivado(post.id, !post.privado).catch(() => ({ ...semConexao, ok: undefined, post: undefined }));
    setErro(r.erro);
    if (r.post) aoMudar?.(r.post);
    if (r.ok) recado({ texto: r.ok });
  });

  const perfil = `/comunidade/perfil/${post.autor.id}`, endereco = `/comunidade/${post.id}`, l = post.livro;
  return (
    <article ref={caixa} className={aberta ? "cartao post post-aberto" : "cartao post"} aria-label={`Publicação de ${post.autor.nome}`} aria-busy={ocupado}>
      <Link href={perfil} className="post-foto" aria-hidden="true" tabIndex={-1}><Avatar nome={post.autor.nome} foto={post.autor.foto} tamanho={44} /></Link>
      <header className="post-topo">
        <div className="post-quem">
          <Link href={perfil} className="post-nome"><strong>{post.autor.nome}</strong></Link>
          <Elo xp={post.autor.xp} dono={post.meu ? undefined : post.autor.nome} />
          {post.autor.fundador && <Fundador dono={post.meu ? undefined : post.autor.nome} />}
          <Link href={endereco} className="secundario post-quando"><time dateTime={post.data}>{post.quando}</time>{post.editado && ", editado"}</Link>
          {post.privado && <span className="post-privado"><Icone nome="cadeado" tamanho={14} />Só você vê</span>}
        </div>
        {post.meu && modo === "ver" && (
          <MenuPontos rotulo="Opções da publicação" itens={[
            { nome: "Ver desempenho", icone: "dados", aoEscolher: () => setNumeros(true) },
            { nome: "Editar", icone: "lapis", aoEscolher: () => { setErro(undefined); setModo("editar"); } },
            { nome: post.privado ? "Deixar todo mundo ver" : "Deixar só para mim", icone: post.privado ? "olho" : "cadeado", aoEscolher: esconder },
            { nome: "Excluir", icone: "lixeira", aoEscolher: () => { setErro(undefined); setModo("excluir"); } },
          ]} />
        )}
        {numeros && <Desempenho post={post} aoFechar={() => setNumeros(false)} />}
      </header>
      {modo === "editar" ? (
        <div className="post-corpo"><Compor edicao={post} aoTerminar={(salvou, novo) => { setModo("ver"); if (novo) aoMudar?.(novo); if (salvou) recado({ texto: "Alterações salvas." }); }} /></div>
      ) : (
        <div className="post-corpo">
          {post.texto && <p className="post-texto"><TextoDoPost {...post} /></p>}
          {post.trecho && <blockquote className="citacao">{post.trecho}</blockquote>}
          {post.imagem?.url && (
            <a href={post.imagem.url} className="post-imagem" {...FORA} aria-label="Abrir a imagem">
              {/* eslint-disable-next-line @next/next/no-img-element -- URL assinada de curta duração */}
              <img src={post.imagem.url} alt={`Imagem publicada por ${post.autor.nome}`} loading="lazy" decoding="async" />
            </a>
          )}
          {post.link && <a href={post.link} className="post-link" {...FORA}><Icone nome="link" tamanho={20} /><span>{linkCurto(post.link)}</span></a>}
          {l && (l.modelo ? (
            <div className="post-livro">
              <Capa titulo={l.titulo} autor={l.autor} modelo={l.modelo} imagem={l.imagem} />
              <span><strong>{l.titulo}</strong><span className="secundario">{l.autor}</span></span>
            </div>
          ) : <p className="post-assunto"><Icone nome="estante" tamanho={18} /><span><strong>{l.titulo}</strong>{l.autor && `, ${l.autor}`}</span></p>)}
          {modo === "excluir" ? (
            <div className="post-confirmar" role="alertdialog" aria-label="Excluir esta publicação?">
              <span>Excluir esta publicação?{post.respostas > 0 && " Os comentários também somem."}</span>
              <div className="linha">
                <Botao disabled={ocupado} onClick={apagar}>{ocupado ? "Excluindo" : "Excluir"}</Botao>
                <Botao variante="contorno" autoFocus onClick={() => setModo("ver")}>Cancelar</Botao>
              </div>
            </div>
          ) : (
            <div className="post-acoes">
              <button type="button" className="acao curtir" aria-pressed={vista.curti} aria-label={`Curtir, ${plural(vista.curtidas, "curtida", "curtidas")}`} onClick={alternar}>
                <Icone nome="curtir" tamanho={22} cheio={vista.curti} />{vista.curtidas > 0 && <span>{vista.curtidas}</span>}
              </button>
              <Link href={endereco} className="acao" aria-label={`Comentar, ${plural(post.respostas, "comentário", "comentários")}`}>
                <Icone nome="comentar" tamanho={22} />{post.respostas > 0 && <span>{post.respostas}</span>}
              </Link>
            </div>
          )}
          {erro && <p className="aviso" role="alert">{erro}</p>}
        </div>
      )}
    </article>
  );
}

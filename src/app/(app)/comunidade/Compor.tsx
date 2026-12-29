"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Avatar } from "@/componentes/Avatar";
import { Botao } from "@/componentes/Botao";
import { Icone } from "@/componentes/Icones";
import { Selecao } from "@/componentes/Selecao";
import { TEXTO_MAXIMO } from "@/lib/comunidade/regras";
import { publicar } from "./acoes";

type Props = {
  nome: string; foto: string | null;
  livros?: { id: string; titulo: string }[]; livroInicial?: string;
  grifo?: { id: string; texto: string; livro: string } | null;
  respostaA?: string;
};

export function Compor({ nome, foto, livros = [], livroInicial = "", grifo = null, respostaA }: Props) {
  const rota = useRouter();
  const [texto, setTexto] = useState("");
  const [livro, setLivro] = useState(livroInicial);
  const [aviso, setAviso] = useState<{ erro?: string; ok?: string }>({});
  const [enviando, iniciar] = useTransition();
  const resta = TEXTO_MAXIMO - texto.length;
  const rotulo = respostaA ? "Sua resposta" : "Nova publicação";

  const enviar = () => iniciar(async () => {
    const r = await publicar({ texto, livro, grifo: grifo?.id, respostaA }).catch(() => ({ erro: "Sem conexão. Seu texto continua aqui." }));
    setAviso(r);
    if (r.erro) return;
    setTexto("");
    setLivro("");
    if (grifo || livroInicial) rota.replace("/comunidade", { scroll: false });
  });

  return (
    <form className="cartao compor" aria-label={rotulo} onSubmit={(e) => { e.preventDefault(); enviar(); }}>
      <Avatar nome={nome} foto={foto} tamanho={44} />
      <div className="compor-corpo">
        <textarea aria-label={rotulo} rows={respostaA ? 1 : 2} maxLength={TEXTO_MAXIMO} value={texto} disabled={enviando}
          onChange={(e) => { setTexto(e.target.value); setAviso({}); }}
          placeholder={respostaA ? "Escreva uma resposta" : grifo ? "O que essa frase fez você pensar?" : "O que o seu livro fez você pensar hoje?"} />
        {grifo && (
          <div className="compor-grifo">
            <blockquote className="citacao">{grifo.texto}<cite>{grifo.livro}</cite></blockquote>
            <Botao href="/comunidade" replace scroll={false} variante="icone" aria-label="Tirar o grifo"><Icone nome="fechar" tamanho={18} /></Botao>
          </div>
        )}
        <div className="compor-pe">
          {!grifo && livros.length > 0 && (
            <Selecao rotulo="Marcar um livro" valor={livro} aoMudar={setLivro} opcoes={[["", "Marcar um livro"], ...livros.map((l) => [l.id, l.titulo] as const)]} />
          )}
          {texto.length > 0 && <span className={resta <= 40 ? "compor-conta compor-fim" : "compor-conta"} aria-label={`Restam ${resta} caracteres`}>{resta}</span>}
          <Botao type="submit" disabled={enviando || (!texto.trim() && !grifo)}>{enviando ? "Publicando" : respostaA ? "Responder" : "Publicar"}</Botao>
        </div>
        {aviso.erro && <p className="aviso" role="alert">{aviso.erro}</p>}
        <p className={aviso.ok ? "aviso" : "so-leitor"} role="status">{aviso.ok}</p>
      </div>
    </form>
  );
}

"use client";

import { getImageProps } from "next/image";
import { useEffect, useRef, useState, useTransition } from "react";
import { Botao } from "@/componentes/Botao";
import { Capa } from "@/componentes/Capa";
import { enderecoDaCapa, type Indicacao } from "@/lib/dicas/catalogo";
import { responderIndicacao } from "./livros-acoes";

export function ProximaMordida({ indicacao: i, motivo }: { indicacao: Indicacao; motivo: string }) {
  const [erro, setErro] = useState<string>();
  // A capa oficial do livro. Se ela não chegar, entra a capa pronta do app.
  const [semCapa, setSemCapa] = useState(false);
  const cartao = useRef<HTMLElement>(null);
  const { props: { src } } = getImageProps({ src: enderecoDaCapa(i.imagem), alt: "", width: 384, height: 576 });
  useEffect(() => {
    // A imagem pode ter falhado antes de o React assumir a página.
    const img = cartao.current?.querySelector<HTMLImageElement>(".capa img");
    if (img?.complete && !img.naturalWidth && img.currentSrc) setSemCapa(true);
  }, []);
  const [ocupado, iniciar] = useTransition();
  const responder = (r: "quero" | "ja_li" | "nao_curti") => iniciar(async () => setErro((await responderIndicacao(i.titulo, r)).erro));
  return (
    <article ref={cartao} className="cartao mordida" aria-busy={ocupado} onErrorCapture={() => setSemCapa(true)}>
      <Capa titulo={i.titulo} autor={i.autor} modelo={i.capa} imagem={semCapa ? null : src} />
      <div className="mordida-texto">
        <p className="secundario">{motivo}</p>
        <h3>{i.titulo}</h3>
        <p>{i.autor}</p>
        <ul className="etiquetas"><li>{i.genero}</li><li>{i.tema}</li></ul>
      </div>
      <p className="mordida-resumo">{i.resumo}</p>
      {erro && <p className="aviso mordida-resumo" role="alert">{erro}</p>}
      <div className="linha mordida-botoes">
        <Botao disabled={ocupado} onClick={() => responder("quero")}>Quero ler</Botao>
        <Botao variante="contorno" disabled={ocupado} onClick={() => responder("ja_li")}>Já li</Botao>
        <Botao variante="texto" disabled={ocupado} onClick={() => responder("nao_curti")}>Não curti</Botao>
      </div>
    </article>
  );
}

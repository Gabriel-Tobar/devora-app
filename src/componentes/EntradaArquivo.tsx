"use client";

import { useEffect, useRef } from "react";

type Props = { accept: string; disabled?: boolean; aoEscolher: (arquivo: File) => void };

/** Campo de arquivo escondido dentro de um botão (label). */
export function EntradaArquivo({ accept, disabled, aoEscolher }: Props) {
  const campo = useRef<HTMLInputElement>(null);
  const pegar = () => {
    const arquivo = campo.current?.files?.[0];
    if (!arquivo) return;
    campo.current!.value = ""; // permite escolher o mesmo arquivo de novo
    aoEscolher(arquivo);
  };
  // Em aparelho lento dá para escolher antes de a página terminar de ligar; sem isto a escolha se perderia.
  const primeira = useRef(pegar);
  useEffect(() => primeira.current(), []);
  return <input ref={campo} className="so-leitor" type="file" accept={accept} disabled={disabled} onChange={pegar} />;
}

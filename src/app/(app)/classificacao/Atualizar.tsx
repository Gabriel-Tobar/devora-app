"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Botao } from "@/componentes/Botao";
import { Icone } from "@/componentes/Icones";

export function Atualizar({ hora }: { hora: string }) {
  const { refresh } = useRouter();
  const [buscando, iniciar] = useTransition();
  return (
    <div className="atualizar" aria-busy={buscando}>
      <span className="secundario" role="status">{buscando ? "Atualizando" : `Atualizada às ${hora}`}</span>
      <Botao variante="icone" aria-label="Atualizar a classificação" onClick={() => { if (!buscando) iniciar(refresh); }}><Icone nome="atualizar" /></Botao>
    </div>
  );
}

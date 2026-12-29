"use client";

import { useState, useTransition } from "react";
import { Botao } from "@/componentes/Botao";
import { coresDe, type Preferencias } from "@/lib/leitor";
import { ControlesLeitura } from "../ControlesLeitura";
import { salvarPreferencias } from "./acoes";

export function AjustesLeitor({ inicial }: { inicial: Preferencias }) {
  const [p, setP] = useState(inicial);
  const [aviso, setAviso] = useState<{ erro?: string; ok?: string }>({});
  const [ocupado, iniciar] = useTransition();
  const { fundo, letra } = coresDe(p);
  const mudar = (parte: Partial<Preferencias>) => { setP({ ...p, ...parte }); setAviso({}); };

  return (
    <section className="cartao pilha">
      <h2>Leitura</h2>
      <p className="previa" style={{ background: fundo, color: letra, fontSize: p.tamanho }}>
        Retórica dos namorados, dá-me uma comparação exata e poética para dizer o que foram aqueles olhos de Capitu.
      </p>
      <ControlesLeitura p={p} mudar={mudar} />
      {aviso.erro && <p className="aviso" role="alert">{aviso.erro}</p>}
      {aviso.ok && <p className="aviso" role="status">{aviso.ok}</p>}
      <Botao largo disabled={ocupado} onClick={() => iniciar(async () => setAviso(await salvarPreferencias(p)))}>{ocupado ? "Salvando" : "Salvar ajustes"}</Botao>
    </section>
  );
}

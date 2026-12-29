"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Botao } from "./Botao";

type Recado = { texto: string; desfazer?: () => void };
const Contexto = createContext<(r: Recado | null) => void>(() => {});

/** Mostra um recado no rodapé, com Desfazer quando houver. Continua na tela mesmo que o item suma. */
export const useRecado = () => useContext(Contexto);

export function Recados({ children }: { children: React.ReactNode }) {
  const [recado, setRecado] = useState<Recado | null>(null);
  const mostrar = useCallback((r: Recado | null) => setRecado(r), []);
  useEffect(() => {
    if (!recado) return;
    const t = setTimeout(() => setRecado(null), recado.desfazer ? 8000 : 5000);
    return () => clearTimeout(t);
  }, [recado]);
  return (
    <Contexto value={mostrar}>
      {children}
      {recado && (
        <div className="recado" role="status">
          <span>{recado.texto}</span>
          {recado.desfazer && <Botao variante="claro" onClick={() => { const { desfazer } = recado; setRecado(null); desfazer!(); }}>Desfazer</Botao>}
        </div>
      )}
    </Contexto>
  );
}

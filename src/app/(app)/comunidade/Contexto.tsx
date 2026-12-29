"use client";

import { createContext, useContext } from "react";

export type Marcavel = { id: string; nome: string; arroba: string; foto: string | null };
type Dados = { eu: { id: string; nome: string; foto: string | null }; livros: { id: string; titulo: string }[]; pessoas: Marcavel[] };

const Contexto = createContext<Dados | null>(null);

/** Quem está vendo, a estante e as pessoas para marcar com @: publicar, responder e editar usam os três. */
export function DadosDaComunidade({ children, ...dados }: Dados & { children: React.ReactNode }) {
  return <Contexto value={dados}>{children}</Contexto>;
}
export function useComunidade() {
  const d = useContext(Contexto);
  if (!d) throw new Error("Use dentro de comunidade/layout.tsx");
  return d;
}

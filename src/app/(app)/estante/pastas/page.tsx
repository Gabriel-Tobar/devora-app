import type { Metadata } from "next";
import { Botao } from "@/componentes/Botao";
import { Icone } from "@/componentes/Icones";
import { buscarPerfil, listarPastas } from "@/lib/livros/dados";
import { EditarPastas } from "./EditarPastas";

export const metadata: Metadata = { title: "Editar pastas" };

export default async function PaginaPastas() {
  const [pastas, { fixas }] = await Promise.all([listarPastas(), buscarPerfil()]);
  const todas = [fixas.todos, ...pastas, fixas["quero-ler"]].filter((p) => !("oculta" in p && p.oculta)).map(({ id, nome }) => ({ id, nome }));
  return (
    <div className="secoes estreito">
      <header className="topo">
        <Botao href="/estante" variante="icone" aria-label="Voltar para a estante"><Icone nome="voltar" /></Botao>
        <div className="topo-titulo"><h1>Editar pastas</h1></div>
      </header>
      <EditarPastas pastas={todas} faltamFixas={fixas.todos.oculta || fixas["quero-ler"].oculta} />
    </div>
  );
}

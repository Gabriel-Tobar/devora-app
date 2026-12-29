"use client";

import { useRouter } from "next/navigation";
import { useExcluirLivro } from "../../../AcoesLivro";
import { Confirmar } from "../../../Confirmar";

export function Excluir({ id, titulo }: { id: string; titulo: string }) {
  const rota = useRouter(), excluir = useExcluirLivro();
  return (
    <Confirmar botao="Excluir livro" verbo={["Excluir", "Excluindo"]} pergunta={`Excluir ${titulo}? O arquivo, os grifos e as anotações saem junto. Dá para desfazer logo depois.`}
      acao={async () => { const erro = await excluir(id, titulo); if (!erro) rota.push("/estante"); return { erro }; }} />
  );
}

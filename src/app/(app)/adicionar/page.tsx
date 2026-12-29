import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buscarLivro, etiquetasUsadas, listarPastas } from "@/lib/livros/dados";
import { ehUuid } from "@/lib/livros/regras";
import { Adicionar } from "./Adicionar";

export const metadata: Metadata = { title: "Adicionar livro" };

export default async function PaginaAdicionar({ searchParams }: PageProps<"/adicionar">) {
  const { pasta, livro: livroId } = await searchParams;
  const [pastas, etiquetas] = await Promise.all([listarPastas(), etiquetasUsadas()]);
  const livro = typeof livroId === "string" && ehUuid(livroId) ? await buscarLivro(livroId) : null;
  if (livroId && !livro) notFound();
  return (
    <Adicionar pastas={pastas} etiquetas={etiquetas} pastaInicial={pastas.find((p) => p.id === pasta)?.id}
      livro={livro ? { id: livro.id, capaUrl: livro.capaUrl, dados: livro } : undefined} />
  );
}

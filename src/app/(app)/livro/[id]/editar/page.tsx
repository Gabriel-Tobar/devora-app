import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buscarLivro, etiquetasUsadas, listarPastas } from "@/lib/livros/dados";
import { ehUuid } from "@/lib/livros/regras";
import { Confirmar } from "../../../Confirmar";
import { apagarLivro } from "../../../livros-acoes";
import { Editar } from "./Editar";

export const metadata: Metadata = { title: "Editar livro" };

export default async function PaginaEditar({ params }: PageProps<"/livro/[id]/editar">) {
  const { id } = await params;
  const [livro, pastas, etiquetas] = ehUuid(id) ? await Promise.all([buscarLivro(id), listarPastas(), etiquetasUsadas()]) : [null, [], []];
  if (!livro) notFound();
  return (
    <div className="pilha">
      <Editar livroId={id} pastas={pastas} etiquetasSalvas={etiquetas} inicial={livro} capaUrl={livro.capaUrl} temArquivo={Boolean(livro.arquivo_path)} />
      <div className="estreito">
        <Confirmar botao="Apagar livro" pergunta={`Apagar ${livro.titulo}? O arquivo, os grifos e as anotações somem de vez.`} acao={apagarLivro.bind(null, id)} />
      </div>
    </div>
  );
}

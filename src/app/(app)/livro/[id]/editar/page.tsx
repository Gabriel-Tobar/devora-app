import { notFound } from "next/navigation";
import { buscarLivro, etiquetasUsadas, listarPastas } from "@/lib/livros/dados";
import { ehUuid } from "@/lib/livros/regras";
import { Editar } from "./Editar";
import { Excluir } from "./Excluir";


export default async function PaginaEditar({ params }: PageProps<"/livro/[id]/editar">) {
  const { id } = await params;
  const [livro, pastas, etiquetas] = ehUuid(id) ? await Promise.all([buscarLivro(id), listarPastas(), etiquetasUsadas()]) : [null, [], []];
  if (!livro) notFound();
  return (
    <div className="pilha">
      <Editar livroId={id} pastas={pastas} etiquetasSalvas={etiquetas} inicial={livro} capaUrl={livro.capaUrl} temArquivo={Boolean(livro.arquivo_path)} />
      <div className="estreito">
        <Excluir id={id} titulo={livro.titulo} />
      </div>
    </div>
  );
}

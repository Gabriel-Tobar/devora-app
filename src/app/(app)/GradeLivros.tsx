import Link from "next/link";
import { Capa, corDaCapa } from "@/componentes/Capa";
import { Icone } from "@/componentes/Icones";
import { listarPastas, propsCapa, type LivroNaTela } from "@/lib/livros/dados";
import { rotuloDoLivro } from "@/lib/livros/regras";
import { AcoesLivro } from "./AcoesLivro";

export async function GradeLivros({ livros }: { livros: LivroNaTela[] }) {
  const pastas = (await listarPastas()).map(({ id, nome }) => ({ id, nome }));
  return (
    <ul className="grade-livros">
      {livros.map((l) => (
        <li key={l.id}>
          <Link href={`/livro/${l.id}`} draggable={false} data-livro={l.id} data-titulo={l.titulo} data-pasta-atual={l.folder_id ?? ""}>
            <Capa {...propsCapa(l)} lido={corDaCapa(l.status, l.progresso)} />
            <span className="secundario">{rotuloDoLivro(l)}</span>
          </Link>
          {l.favorito_em && <span className="favorito-marca" role="img" aria-label="Favorito"><Icone nome="curtir" tamanho={16} cheio /></span>}
          <AcoesLivro id={l.id} titulo={l.titulo} pasta={l.folder_id} favorito={Boolean(l.favorito_em)} pastas={pastas} />
        </li>
      ))}
    </ul>
  );
}

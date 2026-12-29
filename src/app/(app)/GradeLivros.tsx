import Link from "next/link";
import { Capa, corDaCapa } from "@/componentes/Capa";
import { propsCapa, type LivroNaTela } from "@/lib/livros/dados";
import { rotuloDoLivro } from "@/lib/livros/regras";

export function GradeLivros({ livros }: { livros: LivroNaTela[] }) {
  return (
    <ul className="grade-livros">
      {livros.map((l) => (
        <li key={l.id}>
          <Link href={`/livro/${l.id}`}>
            <Capa {...propsCapa(l)} lido={corDaCapa(l.status, l.progresso)} />
            <span className="secundario">{rotuloDoLivro(l)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

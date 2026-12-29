import Link from "next/link";
import { Capa } from "@/componentes/Capa";
import type { LivroFavorito } from "@/lib/comunidade/dados";

/** Capas dos favoritos, que deslizam de lado quando não cabem. Com `id`, o livro é de quem está vendo e abre ao tocar. */
export function Favoritos({ livros }: { livros: (LivroFavorito & { id?: string })[] }) {
  return (
    <ul className="favoritos" tabIndex={0} aria-label="Livros favoritos">
      {livros.map(({ id, ...l }, i) => {
        const miolo = <><Capa {...l} /><strong>{l.titulo}</strong><span className="secundario">{l.autor}</span></>;
        return <li key={id ?? i}>{id ? <Link href={`/livro/${id}`} aria-label={`Abrir ${l.titulo}`}>{miolo}</Link> : miolo}</li>;
      })}
    </ul>
  );
}

import Link from "next/link";
import { Avatar } from "@/componentes/Avatar";
import { Medalha } from "@/componentes/Elo";
import { Pato } from "@/componentes/Selo";
import type { Pessoa } from "@/lib/comunidade/dados";
import { lerElo } from "@/lib/elos";

export function CartaoPessoa({ p }: { p: Pessoa }) {
  return (
    <Link href={`/comunidade/perfil/${p.id}`} className="pessoa">
      <Avatar nome={p.nome} foto={p.foto} tamanho={48} />
      <span className="pessoa-texto">
        <span className="pessoa-nome"><strong>{p.nome}</strong><Medalha elo={lerElo(p.xp).elo} tamanho={18} nome />{p.fundador && <Pato tamanho={20} nome />}</span>
        <span className="secundario pessoa-bio">{p.eu ? "Você" : p.bio || `@${p.arroba}`}</span>
      </span>
    </Link>
  );
}

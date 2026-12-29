import Link from "next/link";
import { Avatar } from "@/componentes/Avatar";
import { Selo } from "@/componentes/Selo";
import type { Pessoa } from "@/lib/comunidade/dados";

export function CartaoPessoa({ p }: { p: Pessoa }) {
  return (
    <Link href={`/comunidade/perfil/${p.id}`} className="pessoa">
      <Avatar nome={p.nome} foto={p.foto} tamanho={48} />
      <span className="pessoa-texto">
        <span className="pessoa-nome"><strong>{p.nome}</strong>{p.verificado && <Selo tamanho={18} />}</span>
        <span className="secundario pessoa-bio">{p.eu ? "Você" : p.bio || "Novo por aqui"}</span>
      </span>
    </Link>
  );
}

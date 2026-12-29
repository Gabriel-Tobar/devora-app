"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Avatar } from "./Avatar";

/** A foto no alto da tela, no celular e no tablet: é por ela que se chega ao Perfil. */
export function LinkPerfil({ nome, foto }: { nome: string; foto: string | null }) {
  const aqui = usePathname() === "/perfil";
  return <Link href="/perfil" className="topo-perfil" aria-label="Perfil" aria-current={aqui ? "page" : undefined}><Avatar nome={nome} foto={foto} tamanho={48} /></Link>;
}

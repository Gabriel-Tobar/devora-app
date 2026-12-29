import type { Metadata } from "next";
import { Botao } from "@/componentes/Botao";
import { Icone } from "@/componentes/Icones";
import { buscarPerfil } from "@/lib/livros/dados";
import { sair } from "./acoes";
import { FormPerfil } from "./FormPerfil";
import { FotoPerfil } from "./FotoPerfil";

export const metadata: Metadata = { title: "Perfil" };

export default async function PaginaPerfil() {
  const { id, nome, email, foto } = await buscarPerfil();
  return (
    <div className="pilha perfil estreito">
      <header className="topo">
        <h1>Perfil</h1>
        <Botao href="/configuracoes" variante="icone" aria-label="Configurações"><Icone nome="configuracoes" /></Botao>
      </header>
      <FotoPerfil id={id} nome={nome || email} foto={foto} />
      <FormPerfil nome={nome} email={email} />
      <form action={sair.bind(null, "local")}><Botao variante="contorno" largo type="submit">Sair da conta</Botao></form>
    </div>
  );
}

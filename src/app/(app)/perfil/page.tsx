import type { Metadata } from "next";
import { Botao } from "@/componentes/Botao";
import { exigirConta } from "@/lib/supabase/servidor";
import { sair } from "./acoes";
import { FormPerfil } from "./FormPerfil";

export const metadata: Metadata = { title: "Perfil" };

export default async function PaginaPerfil() {
  const { supabase, id, email } = await exigirConta();
  const { data, error } = await supabase.from("profiles").select("nome").eq("id", id).single();
  if (error) throw new Error("Não foi possível carregar o perfil.");

  return (
    <div className="pilha perfil">
      <h1>Perfil</h1>
      {/* A troca de foto entra na etapa 2, junto com o envio de imagens. */}
      <span className="avatar" aria-hidden="true">{(data.nome || email).charAt(0).toUpperCase()}</span>
      <FormPerfil nome={data.nome} email={email} />
      <form action={sair}><Botao variante="contorno" largo type="submit">Sair da conta</Botao></form>
    </div>
  );
}

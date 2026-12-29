import type { Metadata } from "next";
import { exigirConta } from "@/lib/supabase/servidor";
import { FormNovaSenha } from "../Formulario";

export const metadata: Metadata = { title: "Nova senha" };

export default async function PaginaNovaSenha() {
  await exigirConta();
  return (
    <>
      <h1 className="acesso-titulo">Crie outra senha</h1>
      <FormNovaSenha />
    </>
  );
}

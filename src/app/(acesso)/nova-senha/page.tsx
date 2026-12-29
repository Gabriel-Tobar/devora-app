import { exigirConta } from "@/lib/supabase/servidor";
import { FormNovaSenha } from "../Formulario";


export default async function PaginaNovaSenha() {
  await exigirConta();
  return (
    <>
      <h1 className="acesso-titulo">Crie outra senha</h1>
      <FormNovaSenha />
    </>
  );
}

import type { Metadata } from "next";
import { FormLogin } from "../Formulario";

export const metadata: Metadata = { title: "Entrar" };

export default async function PaginaLogin({ searchParams }: PageProps<"/login">) {
  const { link } = await searchParams;
  return (
    <>
      <h1 className="so-leitor">Entrar</h1>
      <FormLogin avisoInicial={link === "invalido" ? "Esse link venceu ou já foi usado. Peça outro." : undefined} />
    </>
  );
}

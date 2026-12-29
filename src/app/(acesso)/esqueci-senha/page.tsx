import type { Metadata } from "next";
import { FormEsqueci } from "../Formulario";

export const metadata: Metadata = { title: "Esqueci a senha" };

export default function PaginaEsqueci() {
  return (
    <>
      <h1 className="acesso-titulo">Esqueci a senha</h1>
      <FormEsqueci />
    </>
  );
}

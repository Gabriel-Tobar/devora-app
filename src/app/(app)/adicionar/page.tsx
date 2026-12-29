import type { Metadata } from "next";

export const metadata: Metadata = { title: "Adicionar livro" };

// Provisória: o conteúdo entra na etapa 2.
export default function Pagina() {
  return (
    <>
      <h1>Adicionar livro</h1>
      <p className="secundario">O envio de arquivos ainda não está pronto.</p>
    </>
  );
}

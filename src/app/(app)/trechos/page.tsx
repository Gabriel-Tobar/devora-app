import type { Metadata } from "next";

export const metadata: Metadata = { title: "Trechos" };

// Provisória: o conteúdo entra na etapa 4.
export default function Pagina() {
  return (
    <>
      <h1>Trechos</h1>
      <p className="secundario">Tudo o que você grifou e anotou, de todos os livros.</p>
    </>
  );
}

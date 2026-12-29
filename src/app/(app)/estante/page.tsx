import type { Metadata } from "next";

export const metadata: Metadata = { title: "Estante" };

// Provisória: o conteúdo entra na etapa 2.
export default function Pagina() {
  return (
    <>
      <h1>Estante</h1>
      <p className="secundario">Suas pastas e livros vão aparecer aqui.</p>
    </>
  );
}

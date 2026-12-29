"use client";

import { Botao } from "@/componentes/Botao";

export default function Erro({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="tela-aviso">
      <h1>Algo deu errado</h1>
      <p className="secundario">Confira a conexão e tente de novo.</p>
      <Botao onClick={reset}>Tentar de novo</Botao>
    </main>
  );
}

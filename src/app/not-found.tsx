import { Botao } from "@/componentes/Botao";

export default function NaoEncontrada() {
  return (
    <main className="tela-aviso">
      <h1>Página não encontrada</h1>
      <Botao href="/">Voltar para Hoje</Botao>
    </main>
  );
}

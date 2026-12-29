import { Botao } from "@/componentes/Botao";
import { TelaErro } from "@/componentes/TelaErro";

export default function NaoEncontrada() {
  return (
    <TelaErro cena="perdida" titulo="Alguém devorou esta página" texto="O endereço não existe ou mudou de lugar.">
      <Botao href="/">Ir para Hoje</Botao>
      <Botao href="/estante" variante="contorno">Ver a estante</Botao>
    </TelaErro>
  );
}

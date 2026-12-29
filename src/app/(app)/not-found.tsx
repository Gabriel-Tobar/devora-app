import { Botao } from "@/componentes/Botao";
import { TelaErro } from "@/componentes/TelaErro";

/** Livro ou pasta que não existe, foi apagado ou é de outra conta. */
export default function ForaDaEstante() {
  return (
    <TelaErro cena="estante" dentro titulo="Isso não está na sua estante" texto="O livro ou a pasta pode ter sido apagado, ou o link está errado.">
      <Botao href="/estante">Ver a estante</Botao>
      <Botao href="/adicionar" variante="contorno">Adicionar livro</Botao>
    </TelaErro>
  );
}

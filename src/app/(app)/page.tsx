import { Botao } from "@/componentes/Botao";
import { Logo } from "@/componentes/Logo";

export default function PaginaHoje() {
  return (
    <>
      <h1 className="so-leitor">Hoje</h1>
      <div className="so-embaixo"><Logo tamanho="m" /></div>
      <section className="cartao cartao-laranja">
        <h2 className="titulo-grande">Qual vai ser o próximo?</h2>
        <Botao href="/estante" variante="escuro-no-laranja" largo>Ir para a estante</Botao>
      </section>
    </>
  );
}

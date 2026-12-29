import { notFound } from "next/navigation";
import { Barra } from "@/componentes/Barra";
import { Botao } from "@/componentes/Botao";
import { Capa } from "@/componentes/Capa";
import { Carregamento } from "@/componentes/Carregamento";
import { Icone } from "@/componentes/Icones";
import { Logo } from "@/componentes/Logo";

// Vitrine dos componentes, só em desenvolvimento.
export default async function Vitrine({ searchParams }: PageProps<"/componentes">) {
  if (process.env.NODE_ENV === "production") notFound();
  if ((await searchParams).tela === "carregamento") return <Carregamento />;
  return (
    <main className="vitrine">
      <Logo />
      <section>
        <Botao>Principal</Botao>
        <Botao variante="escuro">Escuro</Botao>
        <Botao variante="contorno">Contorno</Botao>
        <Botao variante="icone" aria-label="Voltar"><Icone nome="voltar" /></Botao>
        <Botao disabled>Desativado</Botao>
      </section>
      <section className="cartao cartao-laranja">
        <Botao variante="escuro-no-laranja">Escuro no laranja</Botao>
        <Barra valor={33} rotulo="Progresso no laranja" sobre="laranja" />
      </section>
      <section className="cartao cartao-preto">
        <Botao>Principal</Botao>
        <Botao variante="contorno-no-preto">Contorno no preto</Botao>
      </section>
      <Barra valor={0} rotulo="Vazia" />
      <Barra valor={33} rotulo="Progresso" />
      <Barra valor={100} rotulo="Cheia" />
      <section className="vitrine-capas">
        <Capa titulo="Dom Casmurro" autor="Machado de Assis" modelo="preto" />
        <Capa titulo="Dom Casmurro" autor="Machado de Assis" modelo="preto" lido={33} />
        <Capa titulo="Memórias Póstumas" autor="Machado de Assis" modelo="branco" lido={0} />
        <Capa titulo="O Cortiço" autor="Aluísio Azevedo" modelo="laranja" lido={64} />
        <Capa titulo="O Cortiço" autor="Aluísio Azevedo" modelo="laranja" lido={100} />
      </section>
    </main>
  );
}

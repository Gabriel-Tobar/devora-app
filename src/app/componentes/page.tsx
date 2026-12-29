import { notFound } from "next/navigation";
import { Barra } from "@/componentes/Barra";
import { Botao } from "@/componentes/Botao";
import { Capa } from "@/componentes/Capa";
import { Carregamento } from "@/componentes/Carregamento";
import { Icone } from "@/componentes/Icones";
import { Logo } from "@/componentes/Logo";
import { DesenhoSelo, Fundador, Pato } from "@/componentes/Selo";
import { SELOS } from "@/lib/selos";

// Vitrine dos componentes, só em desenvolvimento.
export default async function Vitrine({ searchParams }: PageProps<"/componentes">) {
  if (process.env.NODE_ENV === "production") notFound();
  const { tela } = await searchParams;
  if (tela === "carregamento") return <Carregamento />;
  if (tela === "falha") throw new Error("Falha de propósito, para ver a tela de erro.");
  return (
    <main className="vitrine">
      <Logo largura={160} />
      <section>
        <Botao>Principal</Botao>
        <Botao variante="neutro">Neutro</Botao>
        <Botao variante="contorno">Contorno</Botao>
        <Botao variante="icone" aria-label="Voltar"><Icone nome="voltar" /></Botao>
        <Botao disabled>Desativado</Botao>
      </section>
      <section className="cartao cartao-laranja">
        <Botao variante="claro">Claro no laranja</Botao>
        <Barra valor={33} rotulo="Progresso no laranja" sobre="laranja" />
      </section>
      <Barra valor={0} rotulo="Vazia" />
      <Barra valor={33} rotulo="Progresso" />
      <Barra valor={100} rotulo="Cheia" />
      <section aria-label="Selos">
        <Pato tamanho={148} /><Pato tamanho={72} /><Pato tamanho={24} /><Pato tamanho={20} /><Fundador dono="Ana" completo /><Fundador />
        {SELOS.map((s) => <DesenhoSelo key={s.id} selo={s} />)}
        {(["brilho", "oculos", "sol", "estante"] as const).map((icone) => <DesenhoSelo key={icone} selo={{ icone, tom: "evento" }} />)}
        <DesenhoSelo selo={SELOS[2]} apagado /><DesenhoSelo selo={SELOS[5]} apagado /><DesenhoSelo selo={SELOS[6]} tamanho={148} />
      </section>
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

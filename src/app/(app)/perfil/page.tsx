import Link from "next/link";
import { Botao } from "@/componentes/Botao";
import { Elo } from "@/componentes/Elo";
import { Fundador, GradeSelos } from "@/componentes/Selo";
import { buscarPassos, buscarPerfil, listarLivros, propsCapa } from "@/lib/livros/dados";
import { meusSelos } from "@/lib/selos-dados";
import { Favoritos } from "../Favoritos";
import { sair } from "./acoes";
import { FormPerfil } from "./FormPerfil";
import { FotoPerfil } from "./FotoPerfil";


export default async function PaginaPerfil() {
  const { id, nome, bio, email, foto, xp, fundador } = await buscarPerfil();
  const [passos, livros, selos] = await Promise.all([buscarPassos(), listarLivros(), meusSelos()]);
  const favoritos = livros.filter((l) => l.favorito_em).sort((a, b) => b.favorito_em!.localeCompare(a.favorito_em!)).map((l) => ({ ...propsCapa(l), id: l.id }));
  const devorados = livros.filter((l) => l.status === "devorado").length;
  const faltam = passos.filter((p) => !p.feito);
  return (
    <div className="pilha perfil estreito">
      <header className="topo">
        <h1>Perfil</h1>
        <div className="linha topo-selos">{fundador && <Fundador />}<Elo xp={xp} /></div>
      </header>
      <FotoPerfil id={id} nome={nome || email} foto={foto} />
      {faltam.length > 0 && (
        <Link href={faltam[0].href} className="cartao">
          <strong>{faltam.length === 1 ? "Falta 1 passo" : `Faltam ${faltam.length} passos`} para começar</strong>
          <span className="secundario bloco">Próximo: {faltam[0].nome.toLowerCase()}.</span>
        </Link>
      )}
      <FormPerfil nome={nome} bio={bio} email={email} />
      <Botao href={`/comunidade/perfil/${id}`} variante="neutro" largo>Ver meu perfil na comunidade</Botao>
      <section className="pilha">
        <div className="topo"><h2>Favoritos</h2><span className="secundario">{devorados === 1 ? "1 livro devorado" : `${devorados} livros devorados`}</span></div>
        {favoritos.length ? <Favoritos livros={favoritos} /> : <p className="cartao secundario">Toque no coração de um livro para ele aparecer aqui e no seu perfil na comunidade.</p>}
      </section>
      <section className="pilha" id="selos">
        <div className="topo"><h2>Selos</h2><span className="secundario">{selos.ganhos} de {selos.acoes.length + selos.eventos.length}</span></div>
        <div className="cartao"><GradeSelos selos={selos.acoes} /></div>
        {selos.eventos.length > 0 && <div className="cartao pilha"><div><h3>Eventos</h3><p className="secundario">Só dá para ganhar nas datas de cada um.</p></div><GradeSelos selos={selos.eventos} /></div>}
      </section>
      <form action={sair.bind(null, "local")}><Botao variante="contorno" largo type="submit">Sair da conta</Botao></form>
    </div>
  );
}

import Link from "next/link";
import { Botao } from "@/componentes/Botao";
import { Selo } from "@/componentes/Selo";
import { buscarPassos, buscarPerfil } from "@/lib/livros/dados";
import { sair } from "./acoes";
import { FormPerfil } from "./FormPerfil";
import { FotoPerfil } from "./FotoPerfil";


export default async function PaginaPerfil() {
  const [{ id, nome, bio, email, foto }, { passos, verificado }] = await Promise.all([buscarPerfil(), buscarPassos()]);
  const faltam = passos.filter((p) => !p.feito);
  return (
    <div className="pilha perfil estreito">
      <header className="topo">
        <h1>Perfil</h1>
        {verificado && <p className="verificado"><Selo tamanho={24} /> Verificado</p>}
      </header>
      <FotoPerfil id={id} nome={nome || email} foto={foto} />
      {!verificado && (
        <Link href={faltam[0].href} className="cartao">
          <strong>{faltam.length === 1 ? "Falta 1 passo" : `Faltam ${faltam.length} passos`} para o selo de verificado</strong>
          <span className="secundario bloco">Próximo: {faltam[0].nome.toLowerCase()}.</span>
        </Link>
      )}
      <FormPerfil nome={nome} bio={bio} email={email} />
      <Botao href={`/comunidade/perfil/${id}`} variante="neutro" largo>Ver meu perfil na comunidade</Botao>
      <form action={sair.bind(null, "local")}><Botao variante="contorno" largo type="submit">Sair da conta</Botao></form>
    </div>
  );
}

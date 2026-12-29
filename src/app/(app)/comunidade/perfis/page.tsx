import { Botao } from "@/componentes/Botao";
import { Icone } from "@/componentes/Icones";
import { listarPessoas } from "@/lib/comunidade/dados";
import { Buscar } from "./Buscar";

export default async function PaginaPerfis() {
  const { pessoas } = await listarPessoas();
  return (
    <div className="secoes">
      <header className="topo">
        <Botao href="/comunidade" variante="icone" aria-label="Voltar para a comunidade"><Icone nome="voltar" /></Botao>
        <div className="topo-titulo"><h1>Todos os perfis</h1></div>
      </header>
      <Buscar pessoas={pessoas} />
    </div>
  );
}

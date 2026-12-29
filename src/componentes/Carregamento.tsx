import { Logo } from "./Logo";

export function Carregamento() {
  return (
    <div className="carregamento" role="status">
      <Logo largura={220} animada />
      <span className="barra barra-claro" aria-hidden="true"><span /></span>
      <span className="carregamento-texto">Abrindo sua estante</span>
    </div>
  );
}

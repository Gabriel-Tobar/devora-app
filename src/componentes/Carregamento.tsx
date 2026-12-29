import { LogoAnimada } from "./Logo";

export function Carregamento() {
  return (
    <div className="carregamento" role="status">
      <LogoAnimada />
      <span className="logo-nome" aria-hidden="true">devora</span>
      <span className="barra barra-claro" aria-hidden="true"><span /></span>
      <span className="carregamento-texto">Abrindo sua estante</span>
    </div>
  );
}

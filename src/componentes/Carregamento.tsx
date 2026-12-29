import { Massa } from "./Massa";

export function Carregamento() {
  return (
    <div className="carregamento" role="status">
      <Massa modo="carregamento" />
      <span className="carregamento-texto">Abrindo sua estante</span>
    </div>
  );
}

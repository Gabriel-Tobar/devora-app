/** Aparece no instante do clique, enquanto os dados chegam. */
export default function Carregando() {
  return (
    <div className="secoes esqueleto" role="status" aria-label="Carregando">
      <span className="osso osso-titulo" />
      <span className="osso osso-cartao" />
      <div className="duas"><span className="osso" /><span className="osso" /></div>
      <span className="osso osso-cartao" />
    </div>
  );
}

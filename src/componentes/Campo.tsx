import { useId, type ComponentProps } from "react";

type Rotulo = { rotulo: string };

export function Campo({ rotulo, ajuda, ...input }: Rotulo & { ajuda?: string } & ComponentProps<"input">) {
  const id = useId();
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <input id={id} aria-describedby={ajuda ? `${id}-a` : undefined} {...input} />
      {ajuda && <span id={`${id}-a`} className="secundario campo-ajuda">{ajuda}</span>}
    </div>
  );
}

export function AreaTexto({ rotulo, ...area }: Rotulo & ComponentProps<"textarea">) {
  const id = useId();
  return <div className="campo"><label htmlFor={id}>{rotulo}</label><textarea id={id} rows={3} {...area} /></div>;
}

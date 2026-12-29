import { useId, type ComponentProps } from "react";

export function Campo({ rotulo, ...input }: { rotulo: string } & ComponentProps<"input">) {
  const id = useId();
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <input id={id} {...input} />
    </div>
  );
}

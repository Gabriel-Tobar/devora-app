"use client";

import { useId, useState, type ComponentProps } from "react";
import { Icone } from "./Icones";

/** Senha com botão de mostrar: quem confere o que digitou não precisa digitar duas vezes. */
export function CampoSenha({ rotulo, ...input }: { rotulo: string } & Omit<ComponentProps<"input">, "type">) {
  const id = useId();
  const [visivel, setVisivel] = useState(false);
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <div className="campo-senha">
        <input id={id} {...input} type={visivel ? "text" : "password"} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
        <button type="button" aria-label={visivel ? "Esconder a senha" : "Mostrar a senha"} aria-pressed={visivel} onClick={() => setVisivel((v) => !v)}><Icone nome="olho" tamanho={20} /></button>
      </div>
    </div>
  );
}

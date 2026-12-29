"use client";

import { useEffect, useState } from "react";
import { Massa } from "./Massa";

/** A massa só entra se o livro demorar: preparar a animação custaria tempo em quem abre na hora. */
export function AbrindoLivro() {
  const [demorou, setDemorou] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setDemorou(true), 500);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="leitor-centro leitor-abrindo" role="status">
      {demorou && <Massa modo="carregamento" largura={200} />}
      <p>Abrindo o livro</p>
    </div>
  );
}

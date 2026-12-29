"use client";

import { Falha } from "@/componentes/Falha";
import "./globals.css";

// Só aparece se o próprio layout raiz falhar. Substitui a página inteira, sem as fontes do layout.
export default function ErroGeral({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="pt-BR" style={{ "--fonte-interface": "system-ui" } as React.CSSProperties}>
      <body><title>Algo deu errado | Devora</title><Falha tentar={retry} /></body>
    </html>
  );
}

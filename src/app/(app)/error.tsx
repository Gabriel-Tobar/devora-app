"use client";

import { Falha } from "@/componentes/Falha";

// Fica dentro do layout do app: o menu continua na tela.
export default function ErroApp({ retry }: { error: unknown; retry: () => void }) {
  return <Falha tentar={retry} dentro />;
}

"use client";

import { Falha } from "@/componentes/Falha";

export default function Erro({ retry }: { error: unknown; retry: () => void }) {
  return <Falha tentar={retry} />;
}

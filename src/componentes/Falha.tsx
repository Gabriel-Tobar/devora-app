"use client";

import { useEffect } from "react";
import { Botao } from "./Botao";
import { TelaErro } from "./TelaErro";
import { useInternet } from "./SemInternet";

/** Tela de falha. Sem internet ela diz isso, e tenta de novo sozinha quando a conexão volta. */
export function Falha({ tentar, dentro }: { tentar: () => void; dentro?: boolean }) {
  const online = useInternet();
  useEffect(() => {
    if (online) return;
    addEventListener("online", tentar);
    return () => removeEventListener("online", tentar);
  }, [online, tentar]);
  return (
    <TelaErro cena="engasgo" dentro={dentro} titulo={online ? "Engasgamos aqui" : "Você está sem internet"}
      texto={online ? "Algo deu errado do nosso lado. O que já estava salvo continua salvo." : "Quando a conexão voltar, tentamos de novo sozinhos."}>
      <Botao onClick={tentar}>Tentar de novo</Botao>
      {/* Recarrega de verdade: depois de uma pane, o estado da página pode estar quebrado. */}
      {/* eslint-disable-next-line @next/next/no-location-assign-relative-destination */}
      <Botao variante="contorno" onClick={() => location.assign("/")}>Ir para Hoje</Botao>
    </TelaErro>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Icone } from "@/componentes/Icones";

/** Procura pessoas e publicações enquanto a pessoa digita. O endereço guarda a busca: voltar e recarregar funcionam. */
export function Busca({ inicial }: { inicial: string }) {
  const rota = useRouter();
  const [valor, setValor] = useState(inicial);
  const [buscando, iniciar] = useTransition();
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(espera.current), []);

  const ir = (v: string) => iniciar(() => rota.replace(v.trim() ? `/comunidade?busca=${encodeURIComponent(v.trim())}` : "/comunidade", { scroll: false }));
  const mudar = (v: string, ja = false) => {
    setValor(v);
    clearTimeout(espera.current);
    if (ja) ir(v); else espera.current = setTimeout(() => ir(v), 350);
  };

  return (
    <search>
      <form className="busca" aria-busy={buscando} onSubmit={(e) => { e.preventDefault(); mudar(valor, true); }}>
        <Icone nome="busca" tamanho={20} />
        <input type="text" enterKeyHint="search" aria-label="Buscar pessoas e publicações" placeholder="Buscar pessoas ou posts" maxLength={80} autoComplete="off" value={valor} onChange={(e) => mudar(e.target.value)} />
        {valor && <button type="button" aria-label="Limpar busca" onClick={() => mudar("", true)}><Icone nome="fechar" tamanho={18} /></button>}
      </form>
    </search>
  );
}

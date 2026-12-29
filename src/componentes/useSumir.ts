"use client";

import { useEffect, useRef, useState } from "react";

const SAIDA = 220;

/** Some sozinho depois de `ms`. Com o mouse ou o foco em cima, espera. */
export function useSumir(ms: number, aoSumir: () => void) {
  const [parado, setParado] = useState(false);
  const [saindo, setSaindo] = useState(false);
  const fim = useRef(aoSumir);
  useEffect(() => { fim.current = aoSumir; });
  useEffect(() => {
    if (parado || saindo) return;
    const t = setTimeout(() => setSaindo(true), ms);
    return () => clearTimeout(t);
  }, [parado, saindo, ms]);
  useEffect(() => {
    if (!saindo) return;
    const t = setTimeout(() => fim.current(), SAIDA);
    return () => clearTimeout(t);
  }, [saindo]);
  const [segura, solta] = [() => setParado(true), () => setParado(false)];
  return { saindo, fechar: () => setSaindo(true), segurar: { onPointerEnter: segura, onPointerLeave: solta, onFocus: segura, onBlur: solta } };
}

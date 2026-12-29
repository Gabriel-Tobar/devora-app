"use client";

import { useEffect, type RefObject } from "react";
import { clienteNavegador } from "@/lib/supabase/navegador";

// Uma publicação conta de novo só depois de um tempo, para rolar a tela para cima e para baixo não inflar o número.
const DE_NOVO = 10 * 60 * 1000, OLHAR = 800;
const contadas = new Map<string, number>();
let fila: string[] = [], espera: ReturnType<typeof setTimeout> | undefined;

const vale = (chave: string) => {
  if (Date.now() - (contadas.get(chave) ?? 0) < DE_NOVO) return false;
  contadas.set(chave, Date.now());
  return true;
};
/** Direto do navegador, sem passar pelas ações do servidor, que esperam uma pela outra. Se falhar, só não conta. */
const enviar = (p_posts: string[], p_abriu: boolean) => void clienteNavegador().rpc("ver_publicacoes", { p_posts, p_abriu }).then(() => {}, () => {});

/** Conta a publicação quando ela fica à vista por um instante, ou quando a conversa é aberta. As da própria pessoa não contam. */
export function useVista(caixa: RefObject<HTMLElement | null>, id: string, contar: boolean, aberta: boolean) {
  useEffect(() => {
    if (!contar) return;
    if (aberta) { if (vale(`${id} aberta`)) enviar([id], true); return; }
    let t: ReturnType<typeof setTimeout> | undefined;
    const olho = new IntersectionObserver(([e]) => {
      clearTimeout(t);
      // Metade da publicação ou, se ela for maior que a tela, metade da tela.
      if (e.intersectionRatio < 0.5 && e.intersectionRect.height < innerHeight / 2) return;
      t = setTimeout(() => {
        olho.disconnect();
        if (!vale(id)) return;
        fila.push(id);
        clearTimeout(espera);
        espera = setTimeout(() => { enviar(fila, false); fila = []; }, 600);
      }, OLHAR);
    }, { threshold: [0, 0.25, 0.5, 0.75] });
    olho.observe(caixa.current!);
    return () => { clearTimeout(t); olho.disconnect(); };
  }, [caixa, id, contar, aberta]);
}

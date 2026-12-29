"use client";

import { useEffect, useRef } from "react";

/** Manchas de cor desfocadas que seguem o mouse, cada uma no seu ritmo. */
export function FundoMovel() {
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const manchas = [...raiz.current!.children] as HTMLElement[];
    if (!matchMedia("(hover: hover)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ritmo = [0.09, 0.045, 0.025];
    const alvo = { x: innerWidth / 2, y: innerHeight / 2 };
    const pos = manchas.map(() => ({ ...alvo }));
    let quadro = 0;
    const andar = () => {
      let longe = false;
      manchas.forEach((m, i) => {
        const p = pos[i];
        p.x += (alvo.x - p.x) * ritmo[i];
        p.y += (alvo.y - p.y) * ritmo[i];
        longe ||= Math.hypot(alvo.x - p.x, alvo.y - p.y) > 0.5;
        m.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`;
      });
      quadro = longe ? requestAnimationFrame(andar) : 0;
    };
    const mover = (e: PointerEvent) => {
      alvo.x = e.clientX;
      alvo.y = e.clientY;
      quadro ||= requestAnimationFrame(andar);
    };
    raiz.current!.dataset.segue = "sim";
    andar();
    addEventListener("pointermove", mover);
    return () => { removeEventListener("pointermove", mover); cancelAnimationFrame(quadro); };
  }, []);
  return <div ref={raiz} className="manchas" aria-hidden="true"><span /><span /><span /></div>;
}

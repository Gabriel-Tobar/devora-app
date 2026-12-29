"use client";

import { useEffect, useRef, useState } from "react";
import { Botao } from "@/componentes/Botao";
import { moverLivro } from "../livros-acoes";

type Pasta = { id: string; nome: string };
type Levando = { livro: string; titulo: string; de: string };
type Aviso = { texto: string; desfazer?: () => void };

// Mouse arrasta ao mexer 6 px. No toque, segurar 350 ms pega o livro; mexer antes disso é só rolar a tela.
const [MEXEU, SEGURA, BORDA] = [6, 350, 48];
/** Alvo que tira o livro da pasta. Pastas de verdade usam o próprio id. */
const FORA = "fora";

/**
 * Deixa arrastar os livros de GradeLivros até uma pasta, com mouse ou dedo.
 * Durante o arrasto, uma bandeja com as pastas sobe do rodapé; os cartões de pasta da tela também recebem.
 * Pelo teclado, o caminho é o campo Pasta, em Editar livro.
 */
export function ArrastarLivros({ pastas, children }: { pastas: Pasta[]; children: React.ReactNode }) {
  const area = useRef<HTMLDivElement>(null);
  const bandeja = useRef<HTMLDivElement>(null);
  const [levando, setLevando] = useState<Levando | null>(null);
  const [sobre, setSobre] = useState<string | null>(null);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const nomes = useRef(pastas);
  useEffect(() => { nomes.current = pastas; }, [pastas]);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 6000);
    return () => clearTimeout(t);
  }, [aviso]);

  useEffect(() => {
    const el = area.current!;
    let g: { item: HTMLElement; dedo: number; toque: boolean; x: number; y: number; espera?: ReturnType<typeof setTimeout>; sombra?: HTMLElement; dx: number; dy: number; quadro: number } | null = null;
    let segurarClique = false;
    let alvoAtual: string | null = null;

    const alvoEm = (x: number, y: number) =>
      document.elementsFromPoint(x, y).map((e) => e.closest<HTMLElement>("[data-pasta]")?.dataset.pasta).find(Boolean) ?? null;
    const marcar = (alvo: string | null) => {
      if (alvo === alvoAtual) return;
      alvoAtual = alvo;
      setSobre(alvo);
      // Os cartões da tela vêm do servidor: o destaque vai direto neles.
      el.querySelectorAll<HTMLElement>("[data-pasta]").forEach((c) => c.classList.toggle("recebe", c.dataset.pasta === alvo));
    };
    const posicionar = () => { if (g?.sombra) g.sombra.style.transform = `translate(${g.x - g.dx}px, ${g.y - g.dy}px) rotate(-4deg)`; };

    const mover = async (l: Levando, para: string | null, volta = false) => {
      const { erro } = await moverLivro(l.livro, para);
      const nome = nomes.current.find((p) => p.id === para)?.nome;
      setAviso(erro ? { texto: "Não deu para mover. Tente de novo." } : {
        texto: nome ? `${l.titulo} foi para ${nome}.` : `${l.titulo} saiu da pasta.`,
        desfazer: volta ? undefined : () => { setAviso(null); mover(l, l.de || null, true); },
      });
    };

    const rolar = () => {
      if (!g?.sombra) return;
      const b = bandeja.current, r = b?.getBoundingClientRect();
      if (b && r && g.y > r.top) {
        if (g.y < r.top + BORDA) b.scrollTop -= 6;
        else if (g.y > r.bottom - BORDA) b.scrollTop += 6;
      } else if (g.y < BORDA * 1.5) scrollBy(0, -9);
      marcar(alvoEm(g.x, g.y));
      g.quadro = requestAnimationFrame(rolar);
    };

    const pegar = () => {
      if (!g) return;
      const capa = g.item.querySelector<HTMLElement>(".capa")!;
      const r = capa.getBoundingClientRect();
      const sombra = capa.cloneNode(true) as HTMLElement;
      sombra.classList.add("levando");
      sombra.setAttribute("aria-hidden", "true");
      // Miniatura acima do dedo ou do cursor, para não tapar o nome da pasta.
      const largura = Math.min(r.width, 76);
      sombra.style.width = `${largura}px`;
      Object.assign(g, { sombra, dx: largura / 2, dy: (r.height / r.width) * largura + (g.toque ? 34 : 26) });
      document.body.append(sombra);
      posicionar();
      g.item.classList.add("saiu");
      document.documentElement.classList.add("arrastando");
      if (g.toque) navigator.vibrate?.(12);
      setAviso(null);
      setLevando({ livro: g.item.dataset.livro!, titulo: g.item.dataset.titulo!, de: g.item.dataset.pastaAtual ?? "" });
      g.quadro = requestAnimationFrame(rolar);
    };

    const largar = (valeu: boolean) => {
      if (!g) return;
      clearTimeout(g.espera);
      const { item, sombra, quadro } = g;
      if (sombra) {
        cancelAnimationFrame(quadro);
        const alvo = valeu ? alvoEm(g.x, g.y) : null;
        const l: Levando = { livro: item.dataset.livro!, titulo: item.dataset.titulo!, de: item.dataset.pastaAtual ?? "" };
        sombra.remove();
        item.classList.remove("saiu");
        document.documentElement.classList.remove("arrastando");
        marcar(null);
        setLevando(null);
        // O clique que vem depois de soltar não abre o livro.
        segurarClique = true;
        setTimeout(() => { segurarClique = false; }, 80);
        if (alvo) {
          const para = alvo === FORA ? null : alvo;
          if ((para ?? "") === l.de) setAviso({ texto: `${l.titulo} já está nessa pasta.` });
          else mover(l, para);
        }
      }
      g = null;
    };

    const desceu = (e: PointerEvent) => {
      const item = (e.target as Element).closest<HTMLElement>("[data-livro]");
      if (!item || !e.isPrimary || e.button !== 0 || g) return;
      const toque = e.pointerType !== "mouse";
      g = { item, dedo: e.pointerId, toque, x: e.clientX, y: e.clientY, dx: 0, dy: 0, quadro: 0 };
      if (toque) g.espera = setTimeout(pegar, SEGURA);
    };
    const mexeu = (e: PointerEvent) => {
      if (!g || e.pointerId !== g.dedo) return;
      const longe = Math.hypot(e.clientX - g.x, e.clientY - g.y) > MEXEU;
      if (!g.sombra) {
        if (!longe) return;
        if (g.toque) { clearTimeout(g.espera); g = null; return; }
        pegar();
      }
      g.x = e.clientX; g.y = e.clientY;
      posicionar();
    };
    const subiu = (e: PointerEvent) => { if (g && e.pointerId === g.dedo) { if (g.sombra) { g.x = e.clientX; g.y = e.clientY; } largar(true); } };
    const cancelou = (e: PointerEvent) => { if (g && e.pointerId === g.dedo) largar(false); };
    // Com o livro na mão, o dedo não rola a tela.
    const naoRola = (e: TouchEvent) => { if (g?.sombra && e.cancelable) e.preventDefault(); };
    const clicou = (e: MouseEvent) => { if (segurarClique) { e.preventDefault(); e.stopPropagation(); } };
    const semMenu = (e: Event) => { if (g?.toque) e.preventDefault(); };
    const semArrastoNativo = (e: Event) => { if ((e.target as Element).closest("[data-livro]")) e.preventDefault(); };
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") largar(false); };

    el.addEventListener("pointerdown", desceu);
    el.addEventListener("click", clicou, true);
    el.addEventListener("contextmenu", semMenu);
    el.addEventListener("dragstart", semArrastoNativo);
    el.addEventListener("touchmove", naoRola, { passive: false });
    addEventListener("pointermove", mexeu);
    addEventListener("pointerup", subiu);
    addEventListener("pointercancel", cancelou);
    addEventListener("keydown", tecla);
    return () => {
      largar(false);
      el.removeEventListener("pointerdown", desceu);
      el.removeEventListener("click", clicou, true);
      el.removeEventListener("contextmenu", semMenu);
      el.removeEventListener("dragstart", semArrastoNativo);
      el.removeEventListener("touchmove", naoRola);
      removeEventListener("pointermove", mexeu);
      removeEventListener("pointerup", subiu);
      removeEventListener("pointercancel", cancelou);
      removeEventListener("keydown", tecla);
    };
  }, []);

  return (
    <div ref={area} className="secoes">
      {children}
      {levando && (
        <div ref={bandeja} className="bandeja" role="group" aria-label="Pastas para soltar o livro">
          <p>{pastas.length ? `Solte em ${sobre === FORA ? "Tirar da pasta" : pastas.find((p) => p.id === sobre)?.nome ?? "uma pasta"}` : "Você ainda não tem pastas. Crie uma em Nova pasta."}</p>
          <div className="bandeja-pastas">
            {pastas.map((p) => (
              <span key={p.id} data-pasta={p.id} className={`bandeja-pasta${sobre === p.id ? " recebe" : ""}${levando.de === p.id ? " atual-pasta" : ""}`}>{p.nome}</span>
            ))}
            {levando.de && <span data-pasta={FORA} className={`bandeja-pasta bandeja-fora${sobre === FORA ? " recebe" : ""}`}>Tirar da pasta</span>}
          </div>
        </div>
      )}
      {aviso && (
        <div className="recado" role="status">
          <span>{aviso.texto}</span>
          {aviso.desfazer && <Botao variante="claro" onClick={aviso.desfazer}>Desfazer</Botao>}
        </div>
      )}
    </div>
  );
}

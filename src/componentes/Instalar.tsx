"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Botao } from "./Botao";

type Convite = Event & { prompt(): Promise<{ outcome: string }> };

// O navegador oferece a instalação uma vez, em qualquer tela: fica guardada até a pessoa querer.
let convite: Convite | null = null;
const ouvintes = new Set<() => void>();
const trocar = (c: Convite | null) => { convite = c; ouvintes.forEach((f) => f()); };
const ouvir = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; };

/** Vai no layout: liga o service worker e guarda o convite de instalação. */
export function PrepararApp() {
  useEffect(() => {
    const chegou = (e: Event) => { e.preventDefault(); trocar(e as Convite); };
    const instalou = () => trocar(null);
    addEventListener("beforeinstallprompt", chegou);
    addEventListener("appinstalled", instalou);
    if (process.env.NODE_ENV === "production") navigator.serviceWorker?.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    return () => { removeEventListener("beforeinstallprompt", chegou); removeEventListener("appinstalled", instalou); };
  }, []);
  return null;
}

type Aparelho = "app" | "iphone" | "android" | "computador";
function qualAparelho(): Aparelho {
  if (matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone) return "app";
  // O iPad se apresenta como Mac, mas tem tela de toque.
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) return "iphone";
  return /Android/.test(navigator.userAgent) ? "android" : "computador";
}
const PASSOS: Record<Exclude<Aparelho, "app">, string[]> = {
  iphone: ["Abra este site no Safari.", "Toque em Compartilhar, o quadrado com a seta para cima.", "Escolha Adicionar à Tela de Início."],
  android: ["Abra este site no Chrome.", "Toque nos três pontinhos, no canto de cima.", "Escolha Instalar app ou Adicionar à tela inicial."],
  computador: ["Abra este site no Chrome ou no Edge.", "Clique no ícone de instalar, no fim da barra de endereço.", "Confirme em Instalar."],
};

export function Instalar() {
  const pronto = useSyncExternalStore(ouvir, () => convite !== null, () => false);
  const aparelho = useSyncExternalStore(ouvir, qualAparelho, () => null);
  const [ajuda, setAjuda] = useState(false);
  if (!aparelho) return null;
  return (
    <section className="cartao pilha">
      <h2>Devora como app</h2>
      {aparelho === "app" ? <p className="secundario">Você já está usando o app instalado neste aparelho.</p> : <>
        <p className="secundario">Fica na tela inicial com o ícone do D e abre em tela cheia, sem a barra do navegador.</p>
        {ajuda && <ol className="instalar-passos">{PASSOS[aparelho].map((p) => <li key={p}>{p}</li>)}</ol>}
        <div className="linha">
          {pronto
            ? <Botao onClick={async () => { const c = convite; trocar(null); await c?.prompt(); }}>Instalar app</Botao>
            : !ajuda && <Botao onClick={() => setAjuda(true)}>Como instalar</Botao>}
        </div>
      </>}
    </section>
  );
}

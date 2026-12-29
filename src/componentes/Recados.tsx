"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { hojeEmSaoPaulo } from "@/lib/dicas/escolha";
import { MOTIVOS, XP, type Ganho } from "@/lib/elos";
import { prepararSom } from "@/lib/som";
import { Botao } from "./Botao";
import { Mordometro } from "./Elo";
import { CartaoGanho, type Ganhou } from "./Ganho";
import { Icone } from "./Icones";
import { useSumir } from "./useSumir";

type Recado = { texto: string; desfazer?: () => void };
const Contexto = createContext<(r: Recado | null) => void>(() => {});

/** Mostra um aviso no canto de baixo, à direita, com Desfazer quando houver. Continua na tela mesmo que o item suma. */
export const useRecado = () => useContext(Contexto);

function CartaoRecado({ recado, aoSumir }: { recado: Recado; aoSumir: () => void }) {
  const { saindo, fechar, segurar } = useSumir(recado.desfazer ? 8000 : 5000, aoSumir);
  return (
    <div className={saindo ? "recado saindo" : "recado"} {...segurar}>
      <span className="recado-marca"><Icone nome="feito" tamanho={18} /></span>
      <span className="recado-texto">{recado.texto}</span>
      {recado.desfazer && <Botao variante="claro" onClick={() => { aoSumir(); recado.desfazer!(); }}>Desfazer</Botao>}
      <button type="button" className="aviso-fechar" aria-label="Fechar aviso" onClick={fechar}><Icone nome="fechar" tamanho={16} /></button>
    </div>
  );
}

const memoria = {
  ler: (chave: string) => { try { return localStorage.getItem(chave); } catch { return null; } },
  guardar: (chave: string, valor: string) => { try { localStorage.setItem(chave, valor); } catch { /* sem espaço: pergunta de novo na próxima */ } },
};

type Props = { conta: { id: string; xp: number; ganho: Ganho | null }; aoEntrar: () => Promise<{ ok: boolean }>; children: React.ReactNode };

/** Avisos do app inteiro. O XP novo chega do servidor junto com a tela: é só comparar com o que já estava aqui. */
export function Recados({ conta, aoEntrar, children }: Props) {
  const [recado, setRecado] = useState<(Recado & { n: number }) | null>(null);
  const [ganhou, setGanhou] = useState<Ganhou | null>(null);
  const [aberto, setAberto] = useState(false);
  const [visto, setVisto] = useState({ id: conta.id, xp: conta.xp });
  const mostrar = useCallback((r: Recado | null) => setRecado((antes) => r && { ...r, n: (antes?.n ?? 0) + 1 }), []);

  if (visto.id !== conta.id || visto.xp !== conta.xp) {
    setVisto({ id: conta.id, xp: conta.xp });
    const mais = conta.xp - visto.xp;
    if (visto.id === conta.id && mais > 0) {
      const motivo = conta.ganho && XP[conta.ganho.tipo] === mais ? MOTIVOS[conta.ganho.tipo] : "Você ganhou pontos";
      setGanhou((g) => ({ n: (g?.n ?? 0) + 1, de: visto.xp, para: conta.xp, motivo: `${motivo}.` }));
    }
  }

  useEffect(() => prepararSom(), []);

  // A primeira visita do dia dá XP, também para quem deixou o app aberto de um dia para o outro.
  useEffect(() => {
    const chave = `dia:${conta.id}`;
    let indo = false;
    const conferir = async () => {
      const hoje = hojeEmSaoPaulo();
      if (indo || document.hidden || memoria.ler(chave) === hoje) return;
      indo = true;
      const r = await aoEntrar().catch(() => null);
      if (r?.ok) memoria.guardar(chave, hoje);
      indo = false;
    };
    void conferir();
    document.addEventListener("visibilitychange", conferir);
    addEventListener("online", conferir);
    return () => { document.removeEventListener("visibilitychange", conferir); removeEventListener("online", conferir); };
  }, [conta.id, aoEntrar]);

  // "Publicado." e "+5 XP" chegam juntos: viram um aviso só.
  const junto = ganhou && recado && !recado.desfazer ? recado.texto : null;
  return (
    <Contexto value={mostrar}>
      {children}
      <div className="avisos" aria-live="polite">
        {recado && !junto && <CartaoRecado key={recado.n} recado={recado} aoSumir={() => setRecado(null)} />}
        {ganhou && <CartaoGanho key={ganhou.n} ganhou={junto ? { ...ganhou, motivo: junto } : ganhou}
          aoAbrir={() => { setGanhou(null); if (junto) setRecado(null); setAberto(true); }} aoSumir={() => { setGanhou(null); if (junto) setRecado(null); }} />}
      </div>
      {aberto && <Mordometro xp={conta.xp} aoFechar={() => setAberto(false)} />}
    </Contexto>
  );
}

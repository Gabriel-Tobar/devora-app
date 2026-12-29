"use client";

import { useRouter } from "next/navigation";
import { useActionState, useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Barra } from "@/componentes/Barra";
import { AbrindoLivro } from "@/componentes/AbrindoLivro";
import { Botao } from "@/componentes/Botao";
import { AreaTexto } from "@/componentes/Campo";
import { Icone } from "@/componentes/Icones";
import { CORES_GRIFO, type Preferencias } from "@/lib/leitor";
import { escreverTrecho, type Trecho } from "@/lib/leitura/conta";
import { abrirEpub } from "@/lib/leitura/epub";
import { MotorEpub, MotorPdf, type GrifoNaTela, type Vista } from "@/lib/leitura/motores";
import { carregarPdfjs } from "@/lib/livros/pdfjs";
import { salvarPreferencias } from "../../../configuracoes/acoes";
import { ControlesLeitura } from "../../../ControlesLeitura";
import { anotar } from "../../../livros-acoes";
import { criarGrifo, guardarLugar, mudarGrifo, tirarGrifo } from "./acoes";

type Props = {
  id: string; titulo: string; formato: "epub" | "pdf"; paginas: number; posicao: string | null; url: string | null;
  preferencias: Preferencias; grifos: GrifoNaTela[];
};
type Selecao = { trecho: Trecho; grifo?: GrifoNaTela };
type Painel = null | { nome: "ajustes" } | { nome: "nota"; grifo?: string } | ({ nome: "grifo" } & Selecao);

// Valores do briefing: mexer 8 px cancela o toque longo, 60 px vira a página, 450 ms dispara o toque longo.
const [MEXEU, VIRA, SEGURA] = [8, 60, 450];
const ZOOM = { min: 1, max: 3, passo: 0.5 };

/** Aumenta ou diminui a frase marcada, uma palavra por vez. */
function Pontas({ mover }: { mover: (ponta: "ini" | "fim", sentido: 1 | -1) => void }) {
  return ([["ini", "Início"], ["fim", "Fim"]] as const).map(([ponta, nome]) => (
    <div key={ponta} className="ajuste">
      <span>{nome}</span>
      <div className="linha">
        <Botao variante="icone" aria-label={`${nome}: uma palavra para trás`} onClick={() => mover(ponta, -1)}><Icone nome="voltar" /></Botao>
        <Botao variante="icone" aria-label={`${nome}: uma palavra para frente`} onClick={() => mover(ponta, 1)}><Icone nome="avancar" /></Botao>
      </div>
    </div>
  ));
}

export function Leitor(props: Props) {
  const { id, titulo } = props;
  const router = useRouter();
  const [inicio] = useState(props); // o que chegou ao abrir; atualizações da página não reiniciam a leitura
  const palco = useRef<HTMLDivElement>(null);
  const motor = useRef<MotorEpub | MotorPdf | null>(null);
  const pendente = useRef<Vista | null>(null);
  const ultima = useRef<Vista | null>(null);
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  const gesto = useRef<{ x: number; y: number; arrasta: boolean; longo: boolean; espera: ReturnType<typeof setTimeout> } | null>(null);
  const [vista, setVista] = useState<Vista | null>(null);
  const [erro, setErro] = useState<string>();
  const [aviso, setAviso] = useState<string>();
  const [barras, setBarras] = useState(true);
  const [painel, setPainel] = useState<Painel>(null);
  const [p, setP] = useState(props.preferencias);
  const [zoom, setZoom] = useState(1);
  const [grifos, setGrifos] = useState(props.grifos);
  const [ocupado, iniciar] = useTransition();
  const epub = inicio.formato === "epub";

  const guardar = useCallback(async (saindo = false) => {
    clearTimeout(relogio.current);
    const v = pendente.current ?? (saindo ? ultima.current : null);
    if (!v) return;
    pendente.current = null;
    const r = await guardarLugar(id, { posicao: v.posicao, progresso: v.progresso, pagina: v.pagina }, saindo).catch(() => ({ ok: false }));
    if (!r.ok) pendente.current ??= v; // sem conexão: tenta de novo na próxima virada ou ao sair
  }, [id]);

  useEffect(() => {
    let vivo = true;
    const cancelar = new AbortController();
    const aoMudar = (v: Vista) => {
      if (!vivo) return;
      setVista(v);
      pendente.current = ultima.current = v;
      clearTimeout(relogio.current);
      relogio.current = setTimeout(() => guardar(), 700);
    };
    (async () => {
      const resposta = inicio.url ? await fetch(inicio.url, { signal: cancelar.signal }) : null;
      if (!resposta?.ok) throw new Error("arquivo");
      const dados = new Uint8Array(await resposta.arrayBuffer());
      if (inicio.formato === "epub") {
        const livro = await abrirEpub(dados);
        if (!vivo) return;
        const m = new MotorEpub(palco.current!, livro, inicio.paginas, aoMudar);
        motor.current = m;
        m.definirGrifos(inicio.grifos);
        await m.abrir(inicio.posicao);
      } else {
        const tarefa = (await carregarPdfjs()).getDocument({ data: dados });
        const doc = await tarefa.promise;
        const fechar = () => { tarefa.destroy(); };
        if (!vivo) return fechar();
        const m = new MotorPdf(palco.current!, doc, fechar, aoMudar);
        motor.current = m;
        await m.abrir(inicio.posicao);
      }
    })().catch(() => { if (vivo) setErro("Não deu para abrir o livro. Confira a conexão e tente de novo."); });

    let espera: ReturnType<typeof setTimeout>;
    const olho = new ResizeObserver(() => { clearTimeout(espera); espera = setTimeout(() => motor.current?.refazer(), 120); });
    olho.observe(palco.current!);
    const saindo = () => { if (document.visibilityState === "hidden") guardar(); };
    document.addEventListener("visibilitychange", saindo);
    return () => {
      vivo = false;
      cancelar.abort();
      clearTimeout(espera);
      olho.disconnect();
      document.removeEventListener("visibilitychange", saindo);
      guardar(true);
      ultima.current = null;
      motor.current?.destruir();
      motor.current = null;
    };
  }, [inicio, guardar]);

  // Remonta com a letra ou o zoom novos, no mesmo lugar do texto.
  useEffect(() => {
    if (motor.current instanceof MotorPdf) motor.current.zoom = zoom;
    motor.current?.refazer();
  }, [p.tamanho, zoom]);
  useEffect(() => { if (motor.current instanceof MotorEpub) motor.current.definirGrifos(grifos); }, [grifos]);
  const trecho = painel?.nome === "grifo" ? painel.trecho : null;
  useEffect(() => { if (motor.current instanceof MotorEpub) motor.current.marcar(trecho); }, [trecho]);

  // Ajustes ficam guardados por pessoa.
  const mexeu = useRef(false);
  useEffect(() => {
    if (!mexeu.current) return;
    const t = setTimeout(async () => { if ((await salvarPreferencias(p)).erro) setAviso("Os ajustes não foram salvos."); }, 600);
    return () => clearTimeout(t);
  }, [p]);
  const mudar = (parte: Partial<Preferencias>) => { mexeu.current = true; setP({ ...p, ...parte }); };

  const virar = useCallback((s: 1 | -1) => { setPainel(null); setAviso(undefined); motor.current?.virar(s); }, []);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") return setPainel(null);
      if ((e.target as HTMLElement).closest("input, textarea, [role=dialog]")) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") virar(1);
      if (e.key === "ArrowLeft" || e.key === "PageUp") virar(-1);
    };
    addEventListener("keydown", tecla);
    return () => removeEventListener("keydown", tecla);
  }, [virar]);

  // Gestos -----------------------------------------------------------------------
  function desceu(e: React.PointerEvent) {
    if (!e.isPrimary || e.button !== 0 || !vista) return;
    const { clientX: x, clientY: y } = e;
    if (zoom === 1) e.currentTarget.setPointerCapture(e.pointerId);
    const espera = setTimeout(() => {
      if (!gesto.current || !(motor.current instanceof MotorEpub)) return;
      gesto.current.longo = true;
      const achado = motor.current.segurar(x, y);
      if (achado) setPainel({ nome: "grifo", ...achado });
    }, SEGURA);
    gesto.current = { x, y, arrasta: false, longo: false, espera };
  }
  function moveu(e: React.PointerEvent) {
    const g = gesto.current;
    if (!g || g.longo || !e.isPrimary) return;
    const dx = e.clientX - g.x;
    if (!g.arrasta && Math.hypot(dx, e.clientY - g.y) > MEXEU) { clearTimeout(g.espera); g.arrasta = true; }
    if (g.arrasta && zoom === 1) motor.current?.arrastar(dx);
  }
  function soltou(e: React.PointerEvent) {
    const g = gesto.current;
    if (!g || !e.isPrimary) return;
    clearTimeout(g.espera);
    gesto.current = null;
    if (g.longo) return;
    const dx = e.clientX - g.x;
    if (g.arrasta) {
      if (zoom > 1) return;
      if (e.type === "pointerup" && Math.abs(dx) >= VIRA) virar(dx < 0 ? 1 : -1);
      else motor.current?.soltar();
    } else if (e.type === "pointerup") {
      if (painel) setPainel(null);
      else setBarras(!barras);
    }
  }

  // Grifos -----------------------------------------------------------------------
  const FALHOU = "Não deu para salvar. Tente de novo.";
  async function grifar(s: Selecao, cor: string): Promise<GrifoNaTela | null> {
    if (s.grifo) {
      if (s.grifo.cor === cor) return s.grifo;
      if (!(await mudarGrifo(s.grifo.id, cor))) return null;
      const novo = { ...s.grifo, cor };
      setGrifos((l) => l.map((g) => (g.id === novo.id ? novo : g)));
      return novo;
    }
    const texto = (motor.current as MotorEpub).textoDe(s.trecho);
    const novo = await criarGrifo(id, { texto, cor, posicao: escreverTrecho(s.trecho), pagina: vista?.pagina ?? 1 });
    if (novo) setGrifos((l) => [...l, novo]);
    return novo;
  }
  const ajustar = (s: Selecao, ponta: "ini" | "fim", sentido: 1 | -1) =>
    setPainel({ nome: "grifo", ...s, trecho: (motor.current as MotorEpub).ajustar(s.trecho, ponta, sentido) });

  const [nota, enviarNota, enviando] = useActionState(async (antes: { erro?: string; ok?: string }, dados: FormData) => {
    const r = await anotar(id, antes, dados);
    if (r.ok) { setPainel(null); setAviso(r.ok); }
    return r;
  }, {});

  const visiveis = barras || painel !== null || Boolean(erro);
  const fechar = <Botao variante="icone" aria-label="Fechar" onClick={() => setPainel(null)}><Icone nome="fechar" /></Botao>;

  return (
    <div className={`leitor sem-menu${epub ? "" : " leitor-pdf"}${zoom > 1 ? " com-zoom" : ""}`} style={{ background: p.fundo, color: p.letra }}>
      <header className="leitor-topo" inert={!visiveis}>
        <Botao variante="icone" aria-label="Voltar para o livro" onClick={() => router.push(`/livro/${id}`)}><Icone nome="voltar" /></Botao>
        <h1>{titulo}</h1>
        <Botao variante="icone" aria-label="Anotar" disabled={!vista} onClick={() => setPainel({ nome: "nota" })}><Icone nome="lapis" /></Botao>
        <Botao variante="icone" aria-label="Ajustes" onClick={() => setPainel({ nome: "ajustes" })}><Icone nome="mais" /></Botao>
      </header>

      <div ref={palco} className="leitor-palco" style={{ fontSize: p.tamanho }} role="region" aria-label="Página do livro"
        onPointerDown={desceu} onPointerMove={moveu} onPointerUp={soltou} onPointerCancel={soltou} onContextMenu={(e) => e.preventDefault()} />
      {!vista && !erro && <AbrindoLivro />}
      {erro && <div className="leitor-centro" role="alert"><p>{erro}</p><Botao onClick={() => location.reload()}>Tentar de novo</Botao></div>}

      {vista && <>
        <Botao variante="icone" className="leitor-seta leitor-antes" aria-label="Página anterior" onClick={() => virar(-1)}><Icone nome="voltar" /></Botao>
        <Botao variante="icone" className="leitor-seta leitor-depois" aria-label="Próxima página" onClick={() => virar(1)}><Icone nome="avancar" /></Botao>
        <footer className="leitor-pe" inert={!visiveis}>
          <Barra valor={vista.progresso * 100} rotulo="Progresso da leitura" />
          <span>{vista.pagina} de {vista.total}</span>
        </footer>
      </>}
      {aviso && visiveis && !painel && <p className="leitor-aviso aviso-caixa" role="status">{aviso}</p>}

      {painel && (
        <section className="painel" role="dialog" aria-label={{ ajustes: "Ajustes", nota: "Anotação", grifo: "Grifar" }[painel.nome]}>
          {painel.nome === "ajustes" && <>
            <div className="topo"><h2>Ajustes</h2>{fechar}</div>
            {!epub && (
              <div className="ajuste" role="group" aria-label="Zoom">
                <span>Zoom</span>
                <div className="linha">
                  <Botao variante="contorno" aria-label="Diminuir zoom" disabled={zoom <= ZOOM.min} onClick={() => setZoom(zoom - ZOOM.passo)}>−</Botao>
                  <output>{zoom * 100}%</output>
                  <Botao variante="contorno" aria-label="Aumentar zoom" disabled={zoom >= ZOOM.max} onClick={() => setZoom(zoom + ZOOM.passo)}>+</Botao>
                </div>
              </div>
            )}
            <ControlesLeitura p={p} mudar={mudar} soFundo={!epub} />
          </>}

          {painel.nome === "nota" && <form action={enviarNota} className="pilha">
            <div className="topo"><h2>Anotação</h2>{fechar}</div>
            <AreaTexto rotulo={`Na página ${vista?.pagina ?? 1}`} name="texto" placeholder="O que você pensou?" maxLength={5000} required autoFocus />
            <input type="hidden" name="pagina" value={vista?.pagina ?? 1} />
            <input type="hidden" name="grifo" value={painel.grifo ?? ""} />
            {nota.erro && <p className="aviso" role="alert">{nota.erro}</p>}
            <Botao type="submit" largo disabled={enviando}>{enviando ? "Salvando" : "Salvar anotação"}</Botao>
          </form>}

          {painel.nome === "grifo" && <>
            <div className="topo"><h2>Grifar</h2>{fechar}</div>
            <div className="grifo-cores">
              {CORES_GRIFO.map(([cor, nome]) => (
                <button key={cor} type="button" style={{ background: cor }} aria-label={`Grifar de ${nome.toLowerCase()}`} aria-pressed={painel.grifo?.cor === cor} disabled={ocupado}
                  onClick={() => iniciar(async () => { if (await grifar(painel, cor)) setPainel(null); else setAviso(FALHOU); })} />
              ))}
            </div>
            {!painel.grifo && <Pontas mover={(ponta, sentido) => ajustar(painel, ponta, sentido)} />}
            <div className="linha linha-igual">
              <Botao variante="contorno" disabled={ocupado} onClick={() => iniciar(async () => {
                const g = await grifar(painel, painel.grifo?.cor ?? CORES_GRIFO[0][0]);
                if (g) setPainel({ nome: "nota", grifo: g.id }); else setAviso(FALHOU);
              })}>Anotar</Botao>
              {painel.grifo && <Botao variante="contorno" disabled={ocupado} onClick={() => iniciar(async () => {
                const g = painel.grifo!;
                if (!(await tirarGrifo(g.id))) return setAviso(FALHOU);
                setGrifos((l) => l.filter((x) => x.id !== g.id));
                setPainel(null);
              })}>Tirar grifo</Botao>}
            </div>
            {aviso && <p className="aviso" role="alert">{aviso}</p>}
          </>}
        </section>
      )}
    </div>
  );
}

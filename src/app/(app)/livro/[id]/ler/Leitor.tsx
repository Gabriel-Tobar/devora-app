"use client";

import { useRouter } from "next/navigation";
import { useActionState, useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Barra } from "@/componentes/Barra";
import { AbrindoLivro } from "@/componentes/AbrindoLivro";
import { Botao } from "@/componentes/Botao";
import { AreaTexto } from "@/componentes/Campo";
import { Icone } from "@/componentes/Icones";
import { contraste, coresDe, PARA_GRIFAR, TAMANHO, type Preferencias } from "@/lib/leitor";
import { escreverTrecho, type Trecho } from "@/lib/leitura/conta";
import { abrirEpub } from "@/lib/leitura/epub";
import { MotorEpub, MotorPdf, type MotorComTexto, type GrifoNaTela, type Vista } from "@/lib/leitura/motores";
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
type Painel = null | { nome: "ajustes" } | { nome: "nota"; grifo?: string } | ({ nome: "grifo"; emCima?: boolean } & Selecao);

// Valores do briefing: mexer 8 px cancela o toque longo, 60 px vira a página, 450 ms dispara o toque longo.
const [MEXEU, VIRA, SEGURA] = [8, 60, 450];
const ZOOM = { min: 1, max: 5, passo: 0.5 };
const entre = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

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
  const motor = useRef<MotorComTexto | null>(null);
  const pendente = useRef<Vista | null>(null);
  const ultima = useRef<Vista | null>(null);
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  const gesto = useRef<{ x: number; y: number; arrasta: boolean; longo: boolean; espera: ReturnType<typeof setTimeout>; achado?: Selecao & { letra: number } } | null>(null);
  // Última cor usada: a frase já aparece pintada com ela.
  const [cor, setCor] = useState<string>(PARA_GRIFAR[0][0]);
  const corAtual = useRef(cor);
  const trocarCor = (c: string) => { corAtual.current = c; setCor(c); localStorage.setItem("devora-cor-grifo", c); };
  const [vista, setVista] = useState<Vista | null>(null);
  const [erro, setErro] = useState<string>();
  const [aviso, setAviso] = useState<string>();
  const [barras, setBarras] = useState(true);
  const [painel, setPainel] = useState<Painel>(null);
  const [p, setP] = useState(props.preferencias);
  const [zoom, setZoom] = useState(1);
  const [grifos, setGrifos] = useState(props.grifos);
  const [medida, setMedida] = useState<string>(); // aparece durante a pinça
  const [balao, setBalao] = useState<{ x: number; y: number; texto: string } | null>(null); // o que o dedo está cobrindo
  const agora = useRef({ tamanho: p.tamanho, zoom });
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
    const guardada = PARA_GRIFAR.find(([c]) => c === localStorage.getItem("devora-cor-grifo"));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- só existe no navegador
    if (guardada) { corAtual.current = guardada[0]; setCor(guardada[0]); }
  }, []);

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
        m.definirGrifos(inicio.grifos);
        await m.abrir(inicio.posicao);
      }
      if (vivo && !localStorage.getItem("devora-dica-leitor")) {
        localStorage.setItem("devora-dica-leitor", "1");
        setAviso("Segure uma frase e arraste o dedo para grifar. Use dois dedos para aproximar.");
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
    agora.current = { tamanho: p.tamanho, zoom };
    if (motor.current instanceof MotorPdf) {
      if (motor.current.zoom === zoom) return; // a pinça já redesenhou
      motor.current.zoom = zoom;
    }
    motor.current?.refazer();
  }, [p.tamanho, zoom]);
  useEffect(() => { motor.current?.definirGrifos(grifos); }, [grifos]);
  const trecho = painel?.nome === "grifo" ? painel.trecho : null;
  const corDaPrevia = painel?.nome === "grifo" && painel.grifo ? painel.grifo.cor : cor;
  useEffect(() => { motor.current?.marcar(trecho, corDaPrevia); }, [trecho, corDaPrevia]);

  // Ajustes ficam guardados por pessoa.
  const mexeu = useRef(false);
  useEffect(() => {
    if (!mexeu.current) return;
    const t = setTimeout(async () => { if ((await salvarPreferencias(p)).erro) setAviso("Os ajustes não foram salvos."); }, 600);
    return () => clearTimeout(t);
  }, [p]);
  const mudar = useCallback((parte: Partial<Preferencias>) => { mexeu.current = true; setP((antes) => ({ ...antes, ...parte })); }, []);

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
  /** Repete acima do dedo as palavras que ele está cobrindo. */
  function mostrarBalao(x: number, y: number, t: Trecho, comeco: boolean) {
    const texto = motor.current!.textoDe(t);
    setBalao({ x, y, texto: texto.length <= 36 ? texto : comeco ? `${texto.slice(0, 34)}…` : `…${texto.slice(-34)}` });
  }
  function desceu(e: React.PointerEvent) {
    if (!e.isPrimary || e.button !== 0 || !vista) return;
    const { clientX: x, clientY: y } = e;
    if (zoom === 1) e.currentTarget.setPointerCapture(e.pointerId);
    const espera = setTimeout(() => {
      if (!gesto.current || !motor.current) return;
      gesto.current.longo = true;
      const achado = motor.current.segurar(x, y);
      if (achado) {
        setAviso(undefined);
        setPainel(null);
        gesto.current.achado = achado;
        motor.current.marcar(achado.trecho, achado.grifo?.cor ?? corAtual.current);
        navigator.vibrate?.(12);
        if (e.pointerType !== "mouse") mostrarBalao(x, y, achado.trecho, true);
        return;
      }
      if (!motor.current.temTexto) { setBarras(true); setAviso("Esta página é uma imagem, então não dá para grifar. Você pode anotar pelo lápis."); }
    }, SEGURA);
    gesto.current = { x, y, arrasta: false, longo: false, espera };
  }
  function moveu(e: React.PointerEvent) {
    const g = gesto.current;
    if (!g || !e.isPrimary) return;
    if (g.longo) {
      // A cor segue o dedo, palavra por palavra. O painel só abre ao soltar.
      if (!g.achado || g.achado.grifo || (!g.arrasta && Math.hypot(e.clientX - g.x, e.clientY - g.y) <= MEXEU)) return;
      g.arrasta = true;
      const trecho = motor.current?.esticar(g.achado.letra, e.clientX, e.clientY);
      if (trecho) { g.achado.trecho = trecho; motor.current?.marcar(trecho, corAtual.current); }
      if (e.pointerType !== "mouse") mostrarBalao(e.clientX, e.clientY, g.achado.trecho, g.achado.letra - g.achado.trecho.ini > g.achado.trecho.fim - g.achado.letra);
      return;
    }
    const dx = e.clientX - g.x;
    if (!g.arrasta && Math.hypot(dx, e.clientY - g.y) > MEXEU) { clearTimeout(g.espera); g.arrasta = true; }
    if (g.arrasta && zoom === 1) motor.current?.arrastar(dx);
  }
  function soltou(e: React.PointerEvent) {
    const g = gesto.current;
    if (!g || !e.isPrimary) return;
    clearTimeout(g.espera);
    gesto.current = null;
    setBalao(null);
    if (g.longo) {
      if (g.achado) setPainel({ nome: "grifo", trecho: g.achado.trecho, grifo: g.achado.grifo, emCima: motor.current!.alturaDe(g.achado.trecho) > innerHeight / 2 });
      return;
    }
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

  // Dois dedos: aproximam a página do PDF e mudam a letra do EPUB, que se reorganiza para caber na tela.
  useEffect(() => {
    // A tela toda escuta: um dos dedos pode cair em uma seta ou em uma barra.
    const el = palco.current!.closest<HTMLElement>(".leitor")!;
    let pinca: { distancia: number; base: number; fator: number; x: number; y: number } | null = null;
    let some: ReturnType<typeof setTimeout>;
    const ler = ({ touches: [a, b] }: TouchEvent) =>
      ({ distancia: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 });
    const comeca = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !motor.current || (e.target as Element).closest(".painel")) return;
      clearTimeout(some);
      if (e.cancelable) e.preventDefault();
      if (gesto.current) {
        clearTimeout(gesto.current.espera);
        if (gesto.current.longo) motor.current.marcar(null);
        else if (gesto.current.arrasta) motor.current.soltar();
        gesto.current = null;
        setBalao(null);
      }
      pinca = { ...ler(e), base: epub ? agora.current.tamanho : agora.current.zoom, fator: 1 };
    };
    const mexe = (e: TouchEvent) => {
      // Grifando com a página ampliada, o dedo estica a frase em vez de rolar.
      if (gesto.current?.longo && e.cancelable) e.preventDefault();
      if (!pinca || e.touches.length !== 2) return;
      if (e.cancelable) e.preventDefault();
      const { distancia, x, y } = ler(e);
      const m = motor.current;
      if (m instanceof MotorPdf) {
        const zoom = entre((pinca.base * distancia) / pinca.distancia, ZOOM.min, ZOOM.max);
        Object.assign(pinca, { fator: zoom / pinca.base, x, y });
        m.pincar(pinca.fator, x, y);
        setMedida(`${Math.round(zoom * 100)}%`);
      } else {
        const tamanho = entre(Math.round((pinca.base * distancia) / pinca.distancia / TAMANHO.passo) * TAMANHO.passo, TAMANHO.min, TAMANHO.max);
        if (tamanho !== agora.current.tamanho) mudar({ tamanho });
        setMedida(`Letra ${tamanho}`);
      }
    };
    const termina = (e: TouchEvent) => {
      if (!pinca || e.touches.length > 1) return;
      const { base, fator, x, y } = pinca;
      pinca = null;
      if (motor.current instanceof MotorPdf) {
        const zoom = base * fator < 1.08 ? 1 : Math.round(base * fator * 100) / 100;
        motor.current.aproximar(zoom, x, y);
        setZoom(zoom);
      }
      clearTimeout(some);
      some = setTimeout(() => setMedida(undefined), 700);
    };
    const opcoes = { passive: false };
    el.addEventListener("touchstart", comeca, opcoes);
    el.addEventListener("touchmove", mexe, opcoes);
    el.addEventListener("touchend", termina);
    el.addEventListener("touchcancel", termina);
    return () => {
      clearTimeout(some);
      el.removeEventListener("touchstart", comeca);
      el.removeEventListener("touchmove", mexe);
      el.removeEventListener("touchend", termina);
      el.removeEventListener("touchcancel", termina);
    };
  }, [epub, mudar]);

  // Grifos -----------------------------------------------------------------------
  const FALHOU = "Não deu para salvar. Tente de novo.";
  async function grifar(s: Selecao, cor: string): Promise<GrifoNaTela | null> {
    if (s.grifo) {
      if (s.grifo.cor === cor) return s.grifo;
      const [antes, novo] = [s.grifo, { ...s.grifo, cor }];
      const por = (x: GrifoNaTela) => setGrifos((l) => l.map((g) => (g.id === x.id ? x : g)));
      por(novo);
      if (await mudarGrifo(novo.id, cor).catch(() => false)) return novo;
      por(antes);
      return null;
    }
    const texto = motor.current!.textoDe(s.trecho);
    const posicao = escreverTrecho(s.trecho);
    // Aparece na hora; o banco confirma depois.
    const provisorio = { id: `novo-${posicao}`, cor, posicao };
    setGrifos((l) => [...l, provisorio]);
    const novo = await criarGrifo(id, { texto, cor, posicao, pagina: vista?.pagina ?? 1 }).catch(() => null);
    setGrifos((l) => l.flatMap((g) => (g.id !== provisorio.id ? g : novo ?? [])));
    return novo;
  }
  const ajustar = (s: Selecao & { emCima?: boolean }, ponta: "ini" | "fim", sentido: 1 | -1) =>
    setPainel({ nome: "grifo", ...s, trecho: motor.current!.ajustar(s.trecho, ponta, sentido) });

  const [nota, enviarNota, enviando] = useActionState(async (antes: { erro?: string; ok?: string }, dados: FormData) => {
    const r = await anotar(id, antes, dados);
    if (r.ok) { setPainel(null); setAviso(r.ok); }
    return r;
  }, {});

  // A barra do celular acompanha: no escuro, uma faixa clara no alto ofusca.
  const { fundo, letra } = coresDe(p);
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]'), antes = meta?.content;
    if (meta) meta.content = fundo;
    return () => { if (meta && antes) meta.content = antes; };
  }, [fundo]);

  // Letra clara some em cima de cor pastel cheia: aí o grifo fica translúcido.
  const letraClara = contraste(letra, "#000000") > contraste(letra, "#FFFFFF");
  const visiveis = barras || painel !== null || Boolean(erro);
  const fechar = <Botao variante="icone" aria-label="Fechar" onClick={() => setPainel(null)}><Icone nome="fechar" /></Botao>;

  return (
    <div className={`leitor sem-menu${epub ? "" : " leitor-pdf"}${zoom > 1 ? " com-zoom" : ""}${p.noite ? " leitor-noite" : ""}`} style={{ background: fundo, color: letra, "--marca": letraClara ? 0.42 : 1 } as React.CSSProperties}>
      <header className="leitor-topo" inert={!visiveis}>
        <Botao variante="icone" aria-label="Voltar para o livro" onClick={() => router.push(`/livro/${id}`)}><Icone nome="voltar" /></Botao>
        <h1>{titulo}</h1>
        <Botao variante="icone" aria-label="Noite" aria-pressed={p.noite} onClick={() => mudar({ noite: !p.noite })}><Icone nome="lua" cheio={p.noite} /></Botao>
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

      {balao && (
        <div className="leitor-balao" aria-hidden="true" style={{ top: balao.y > 150 ? balao.y - 100 : balao.y + 60, left: `clamp(16px, ${balao.x}px - 130px, 100vw - 276px)` }}>
          <span style={{ background: cor }}>{balao.texto}</span>
        </div>
      )}
      {medida && <output className="leitor-medida">{medida}</output>}

      {painel && (
        <section className={`painel${painel.nome === "grifo" && painel.emCima ? " painel-cima" : ""}`} role="dialog" aria-label={{ ajustes: "Ajustes", nota: "Anotação", grifo: "Grifar" }[painel.nome]}>
          {painel.nome === "ajustes" && <>
            <div className="topo"><h2>Ajustes</h2>{fechar}</div>
            {!epub && (
              <div className="ajuste" role="group" aria-label="Zoom">
                <span>Zoom</span>
                <div className="linha">
                  <Botao variante="contorno" aria-label="Diminuir zoom" disabled={zoom <= ZOOM.min} onClick={() => setZoom(entre(zoom - ZOOM.passo, ZOOM.min, ZOOM.max))}>−</Botao>
                  <output>{Math.round(zoom * 100)}%</output>
                  <Botao variante="contorno" aria-label="Aumentar zoom" disabled={zoom >= ZOOM.max} onClick={() => setZoom(entre(zoom + ZOOM.passo, ZOOM.min, ZOOM.max))}>+</Botao>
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
              {PARA_GRIFAR.map(([cor, nome]) => (
                <button key={cor} type="button" style={{ background: cor }} aria-label={`Grifar de ${nome.toLowerCase()}`} aria-pressed={corDaPrevia === cor} disabled={ocupado}
                  // Fora da transição: dentro dela, o React só pintaria depois da resposta do servidor.
                  onClick={async () => { trocarCor(cor); setPainel(null); if (!(await grifar(painel, cor))) setAviso(FALHOU); }} />
              ))}
            </div>
            {!painel.grifo && <Pontas mover={(ponta, sentido) => ajustar(painel, ponta, sentido)} />}
            <div className="linha linha-igual">
              <Botao variante="contorno" disabled={ocupado} onClick={() => iniciar(async () => {
                const g = await grifar(painel, corDaPrevia);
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

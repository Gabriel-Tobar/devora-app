// Sons do Mordômetro, tocados na hora pelo navegador: uma mordida e notas que sobem. Sem arquivo de áudio.
export type Som = "xp" | "elo" | "selo";
const CHAVE = "som";
let contexto: AudioContext | undefined;

export const somLigado = () => { try { return localStorage.getItem(CHAVE) !== "nao"; } catch { return true; } };
export function ligarSom(sim: boolean) {
  try { if (sim) localStorage.removeItem(CHAVE); else localStorage.setItem(CHAVE, "nao"); } catch { /* sem espaço: vale só nesta tela */ }
  dispatchEvent(new Event("devora-som"));
}
export const ouvirSom = (mudou: () => void) => { addEventListener("devora-som", mudou); return () => removeEventListener("devora-som", mudou); };

/** Monta o som em qualquer contexto, também no que só calcula (usado no teste). Devolve a duração. */
export function compor(c: BaseAudioContext, som: Som, t = c.currentTime) {
  const saida = c.createGain();
  saida.gain.value = 0.9;
  saida.connect(c.destination);

  const mordida = (em: number, forca: number) => {
    const n = Math.floor(c.sampleRate * 0.09), ruido = c.createBuffer(1, n, c.sampleRate), d = ruido.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
    const f = c.createBufferSource(), filtro = c.createBiquadFilter(), g = c.createGain();
    f.buffer = ruido; filtro.type = "bandpass"; filtro.frequency.value = 1700; filtro.Q.value = 0.8; g.gain.value = forca;
    f.connect(filtro).connect(g).connect(saida);
    f.start(em);
  };
  const nota = (hz: number, em: number, dura: number, forca: number) => {
    for (const [tipo, x, parte] of [["triangle", 1, 1], ["sine", 2, 0.35]] as const) {
      const o = c.createOscillator(), g = c.createGain();
      o.type = tipo; o.frequency.value = hz * x;
      g.gain.setValueAtTime(0.0001, em);
      g.gain.exponentialRampToValueAtTime(forca * parte, em + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, em + dura);
      o.connect(g).connect(saida);
      o.start(em); o.stop(em + dura + 0.02);
    }
  };

  if (som === "selo") {
    // Um carimbo: batida grave e seca, e duas notas que se abrem.
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(58, t + 0.12);
    g.gain.setValueAtTime(0.36, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g).connect(saida); o.start(t); o.stop(t + 0.22);
    mordida(t, 0.5);
    [783.99, 1174.66].forEach((hz, i) => nota(hz, t + 0.16 + i * 0.1, 0.4, 0.26));
    [987.77, 1567.98].forEach((hz) => nota(hz, t + 0.38, 0.9, 0.2));
    return 1.4;
  }
  mordida(t, 0.9); mordida(t + 0.1, 0.7);
  if (som === "xp") {
    [659.25, 783.99, 1046.5].forEach((hz, i) => nota(hz, t + 0.2 + i * 0.085, i === 2 ? 0.55 : 0.28, 0.3));
    return 1;
  }
  [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((hz, i) => nota(hz, t + 0.22 + i * 0.1, 0.34, 0.28));
  [1046.5, 1318.51, 1567.98].forEach((hz) => nota(hz, t + 0.78, 1.3, 0.2));
  nota(2093, t + 0.95, 0.9, 0.09);
  return 2.2;
}

/** O navegador só libera som depois de um toque. No primeiro, a saída fica pronta para os avisos seguintes. */
export function prepararSom() {
  const eventos = ["click", "touchend", "keydown"] as const;
  const soltar = () => eventos.forEach((e) => removeEventListener(e, abrir, true));
  const abrir = () => {
    if (!somLigado()) return;
    contexto ??= new AudioContext();
    void contexto.resume().then(() => { if (contexto?.state === "running") soltar(); }).catch(() => {});
  };
  eventos.forEach((e) => addEventListener(e, abrir, { capture: true, passive: true }));
  return soltar;
}

/** Toca daqui a `espera` segundos ou, se ainda não houve toque na página, no primeiro. Devolve como desistir. */
export function tocar(som: Som, espera = 0) {
  let valendo = true;
  const pedido = performance.now();
  const eventos = ["click", "touchend", "keydown"] as const;
  const soltar = () => eventos.forEach((e) => removeEventListener(e, tentar, true));
  const tentar = async () => {
    if (!valendo || !somLigado()) return;
    try {
      contexto ??= new AudioContext();
      if (contexto.state !== "running") await contexto.resume();
      if (!valendo || contexto.state !== "running") return;
      valendo = false; soltar();
      compor(contexto, som, contexto.currentTime + Math.max(0.02, espera - (performance.now() - pedido) / 1000));
    } catch { /* aparelho sem áudio */ }
  };
  if (navigator.userActivation?.hasBeenActive ?? true) void tentar();
  if (valendo) eventos.forEach((e) => addEventListener(e, tentar, { capture: true, passive: true }));
  return () => { valendo = false; soltar(); };
}

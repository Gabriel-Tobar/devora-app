import { carregarPdfjs } from "@/lib/livros/pdfjs";
import { fraseEm, lerPosicao, lerTrecho, moverPalavra, paginaDoProgresso, progressoDoLivro, type Trecho } from "./conta";
import { CORES_GRIFO } from "@/lib/leitor";
import type { Capitulo, LivroEpub } from "./epub";

export type Vista = { posicao: string; progresso: number; pagina: number; total: number };
export type GrifoNaTela = { id: string; cor: string; posicao: string };

export interface Motor {
  abrir(posicao: string | null): Promise<void>;
  virar(sentido: 1 | -1): Promise<boolean>;
  arrastar(dx: number): void;
  /** Mudou a tela, a letra ou o zoom: remonta sem perder o lugar. */
  refazer(): Promise<void>;
  destruir(): void;
}

const DURACAO = 280;
const semMovimento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

async function deslizar(e: HTMLElement, ate: number) {
  const anima = e.animate([{ transform: getComputedStyle(e).transform }, { transform: `translateX(${ate}px)` }],
    { duration: semMovimento() ? 0 : DURACAO, easing: "cubic-bezier(.3, .7, .2, 1)" });
  e.style.transform = `translateX(${ate}px)`;
  await anima.finished.catch(() => {});
}

/** O que EPUB e PDF têm em comum: achar, marcar e grifar texto na página. */
export abstract class MotorComTexto implements Motor {
  protected abstract get raiz(): HTMLElement;
  /** Onde ficam as caixas coloridas: anda e cresce junto com o texto. */
  protected abstract get moldura(): HTMLElement;
  protected capitulo = 0; // no PDF, a página
  protected nos: { no: Text; ini: number }[] = [];
  protected tamanho = 0;
  private grifos: GrifoNaTela[] = [];
  private previa: { t: Trecho; cor: string } | null = null;
  protected marcas = Object.assign(document.createElement("div"), { className: "leitor-marcas", ariaHidden: "true" });

  abstract abrir(posicao: string | null): Promise<void>;
  abstract virar(sentido: 1 | -1): Promise<boolean>;
  abstract arrastar(dx: number): void;
  abstract soltar(): Promise<void>;
  abstract refazer(): Promise<void>;
  /** Onde procurar a frase: o parágrafo ou, no PDF, a página inteira. */
  protected abstract blocoDe(alvo: Element): Element | null;

  get temTexto() { return this.tamanho > 0; }

  protected mapear() {
    this.nos = [];
    this.tamanho = 0;
    const passeio = document.createTreeWalker(this.raiz, NodeFilter.SHOW_TEXT);
    while (passeio.nextNode()) {
      const no = passeio.currentNode as Text;
      this.nos.push({ no, ini: this.tamanho });
      this.tamanho += no.length;
    }
  }

  destruir() {
    this.marcas.remove();
  }

  private acharNo(letra: number) {
    let [a, b] = [0, this.nos.length - 1];
    while (a < b) { const m = (a + b + 1) >> 1; if (this.nos[m].ini <= letra) a = m; else b = m - 1; }
    return this.nos[a];
  }

  protected faixaDeTexto(ini: number, fim: number) {
    const r = document.createRange();
    const [a, b] = [this.acharNo(ini), this.acharNo(Math.max(ini, fim - 1))];
    r.setStart(a.no, Math.min(a.no.length, ini - a.ini));
    r.setEnd(b.no, Math.min(b.no.length, fim - b.ini));
    return r;
  }

  definirGrifos(grifos: GrifoNaTela[]) { this.grifos = grifos; this.pintar(); }

  /**
   * Pinta os grifos salvos e a frase que está sendo escolhida, em caixas atrás do texto.
   * Não usa a CSS Highlight API: no Safari ela não aparece com user-select: none, de que os gestos precisam.
   */
  protected pintar() {
    this.marcas.replaceChildren();
    if (!this.tamanho) return;
    const base = this.moldura.getBoundingClientRect();
    const previa = this.previa;
    const todas = this.grifos.map((g) => ({ t: lerTrecho(g.posicao), cor: g.cor, tipo: "grifo" }))
      // A frase em edição cobre o grifo que já estava nela, para a cor nova não se misturar com a antiga.
      .filter(({ t }) => !(previa && t && t.capitulo === previa.t.capitulo && t.ini === previa.t.ini && t.fim === previa.t.fim));
    if (previa) todas.push({ ...previa, tipo: "previa" });
    for (const { t, cor, tipo } of todas) {
      if (!t || t.capitulo !== this.capitulo || t.ini >= this.tamanho) continue;
      const marca = document.createElement("div");
      marca.dataset[tipo] = cor;
      marca.dataset.trecho = `${t.ini}-${Math.min(this.tamanho, t.fim)}`;
      for (const c of this.caixas(t.ini, Math.min(this.tamanho, t.fim))) {
        const caixa = document.createElement("i");
        caixa.style.cssText = `left:${c.left - base.left}px;top:${c.top - base.top}px;width:${c.width}px;height:${c.height}px;background:${cor}`;
        this.decorar?.(caixa, c, cor);
        marca.append(caixa);
      }
      this.marcas.append(marca);
    }
    this.moldura.append(this.marcas);
  }

  /** O PDF desenha as letras dentro da caixa. No EPUB, o texto já fica na frente. */
  protected decorar?(caixa: HTMLElement, lugar: DOMRect, cor: string): void;

  /** Uma caixa por linha de cada pedaço de texto. */
  private caixas(ini: number, fim: number) {
    const r = document.createRange();
    return this.nos.filter((n) => n.ini < fim && n.ini + n.no.length > ini).flatMap(({ no, ini: comeco }) => {
      if (!no.data.trim()) return [];
      r.setStart(no, Math.max(0, ini - comeco));
      r.setEnd(no, Math.min(no.length, fim - comeco));
      return [...r.getClientRects()].filter((c) => c.width > 0);
    });
  }

  /** Mostra a frase escolhida na hora, já na cor do grifo, antes de salvar. */
  marcar(t: Trecho | null, cor: string = CORES_GRIFO[0][0]) {
    if (!t && !this.previa) return;
    this.previa = t && { t, cor };
    this.pintar();
  }

  /** Do ponto onde o dedo segurou até onde ele está agora, em palavras inteiras. */
  esticar(de: number, x: number, y: number): Trecho | null {
    const ate = this.letraEm(x, y)?.letra;
    if (ate === undefined) return null;
    const palavra = (letra: number): [number, number] => {
      const { no, ini } = this.acharNo(letra);
      for (const m of no.data.matchAll(/\S+/g)) if (ini + m.index + m[0].length > letra) return [ini + m.index, ini + m.index + m[0].length];
      return [letra, letra + 1];
    };
    const [a, b] = [palavra(Math.min(de, ate)), palavra(Math.max(de, ate))];
    return { capitulo: this.capitulo, ini: a[0], fim: b[1] };
  }

  /** Meio da frase na tela, para o painel não cobrir o que está sendo grifado. */
  alturaDe(t: Trecho) {
    const r = this.faixaDeTexto(t.ini, t.fim).getBoundingClientRect();
    return (r.top + r.bottom) / 2;
  }

  private letraEm(x: number, y: number): { letra: number; nos: { no: Text; ini: number }[] } | null {
    const alvo = document.elementsFromPoint(x, y).find((e) => this.raiz.contains(e) && e !== this.raiz);
    const bloco = alvo && this.blocoDe(alvo);
    if (!bloco || !this.raiz.contains(bloco)) return null;
    const nos = this.nos.filter(({ no }) => bloco.contains(no));
    for (const { no, ini } of nos) {
      const r = document.createRange();
      r.selectNodeContents(no);
      if (![...r.getClientRects()].some((c) => y >= c.top - 6 && y <= c.bottom + 6)) continue;
      for (let i = 0; i < no.length; i++) {
        r.setStart(no, i); r.setEnd(no, i + 1);
        const c = r.getBoundingClientRect();
        if (x >= c.left && x <= c.right && y >= c.top - 6 && y <= c.bottom + 6) return { letra: ini + i, nos };
      }
    }
    return null;
  }

  /** O que está embaixo do dedo: um grifo que já existe ou a frase. */
  segurar(x: number, y: number): { trecho: Trecho; letra: number; grifo?: GrifoNaTela } | null {
    const achado = this.letraEm(x, y);
    if (!achado) return null;
    for (const grifo of this.grifos) {
      const t = lerTrecho(grifo.posicao);
      if (t?.capitulo === this.capitulo && achado.letra >= t.ini && achado.letra < t.fim) return { trecho: t, letra: achado.letra, grifo };
    }
    const inicio = achado.nos[0].ini;
    const [ini, fim] = fraseEm(achado.nos.map(({ no }) => no.data).join(""), achado.letra - inicio);
    return fim > ini ? { trecho: { capitulo: this.capitulo, ini: inicio + ini, fim: inicio + fim }, letra: achado.letra } : null;
  }

  ajustar(t: Trecho, ponta: "ini" | "fim", sentido: 1 | -1): Trecho {
    const palavras = this.nos.flatMap(({ no, ini }) =>
      [...no.data.matchAll(/\S+/g)].map((m) => [ini + m.index, ini + m.index + m[0].length] as [number, number]));
    const novo = { ...t, [ponta]: moverPalavra(palavras, t[ponta], ponta, sentido) };
    return novo.fim > novo.ini ? novo : t;
  }

  textoDe(t: Trecho) {
    let texto = "", antes: Element | null = null;
    for (const { no, ini } of this.nos) {
      const parte = no.data.slice(Math.max(0, t.ini - ini), Math.max(0, t.fim - ini));
      if (!parte) continue;
      const bloco = no.parentElement!.closest("p, li, h1, h2, h3, h4, h5, h6, blockquote, td, th, dd, dt, div");
      texto += (antes && bloco !== antes ? " " : "") + parte;
      antes = bloco;
    }
    // Palavra partida no fim da linha do PDF volta a ser uma só.
    return texto.replace(/(\p{Ll})-\n(?=\p{Ll})/gu, "$1").replace(/\s+/g, " ").trim();
  }
}

export class MotorEpub extends MotorComTexto {
  private faixa = document.createElement("div");
  private atual: Capitulo | null = null;
  private pagina = 0;
  private paginas = 1;
  private passo = 1;
  /** Letra que marca o lugar. Só muda quando a pessoa vira a página. */
  private letra = 0;
  private ocupado = false;
  private vez = 0;

  protected get raiz() { return this.faixa; }
  protected get moldura() { return this.faixa; }
  protected blocoDe(alvo: Element) { return alvo.closest("p, li, h1, h2, h3, h4, h5, h6, blockquote, td, th, dd, dt, figcaption, pre, div"); }

  constructor(private palco: HTMLElement, private livro: LivroEpub, private totalPaginas: number, private aoMudar: (v: Vista) => void) {
    super();
    this.faixa.className = "leitor-texto";
    palco.replaceChildren(this.faixa);
  }

  async abrir(posicao: string | null) {
    const [c, letra] = lerPosicao(posicao);
    const existe = c < this.livro.pesos.length;
    await this.carregar(existe ? c : 0);
    this.letra = existe ? Math.min(letra, Math.max(0, this.tamanho - 1)) : 0;
    this.mostrar(this.paginaDaLetra(this.letra));
    // Começou por uma página sem nada: vai para a primeira com conteúdo.
    if (!this.temConteudo()) await this.virar(1);
  }

  private temConteudo() { return this.tamanho > 0 || Boolean(this.atual?.imagens.length); }

  private async carregar(i: number) {
    const vez = ++this.vez;
    const novo = await this.livro.carregar(i);
    if (vez !== this.vez) return novo.liberar();
    this.faixa.replaceChildren(novo.conteudo);
    this.atual?.liberar();
    this.atual = novo;
    this.capitulo = i;
    this.mapear();
    await Promise.all(novo.imagens.map((img) => img.decode().catch(() => img.remove())));
    this.medir();
    await document.fonts.ready; // a medida só vale com a fonte certa
    if (vez === this.vez) { this.medir(); this.pintar(); }
  }

  private medir() {
    this.marcas.remove(); // caixas da medida antiga não podem contar como página
    const { clientWidth: l, clientHeight: a } = this.palco;
    const duas = innerWidth > innerHeight && l >= 600;
    const vao = duas ? 64 : 40;
    const e = this.faixa.style;
    e.width = `${l}px`; e.height = `${a}px`; e.columnCount = duas ? "2" : "1"; e.columnGap = `${vao}px`;
    e.setProperty("--altura", `${a}px`);
    this.passo = l + vao;
    this.paginas = Math.max(1, Math.ceil((this.faixa.scrollWidth + vao) / this.passo - 0.02));
  }

  private mostrar(p: number) {
    this.pagina = Math.min(this.paginas - 1, Math.max(0, p));
    this.faixa.style.transform = `translateX(${-this.pagina * this.passo}px)`;
    this.avisar();
  }

  private avisar() {
    const fim = this.capitulo === this.livro.pesos.length - 1 && this.pagina === this.paginas - 1;
    const parte = this.tamanho ? this.letra / this.tamanho : 0;
    const progresso = fim ? 1 : progressoDoLivro(this.livro.pesos, this.capitulo, parte);
    this.aoMudar({ posicao: `${this.capitulo}:${this.letra}`, progresso, pagina: paginaDoProgresso(progresso, this.totalPaginas), total: this.totalPaginas });
  }

  private paginaDaLetra(letra: number): number {
    if (!this.tamanho || letra <= 0) return 0;
    const inicio = this.faixa.getBoundingClientRect().left;
    // Espaço no fim da linha não tem lugar na tela: usa a próxima letra que tem.
    for (let i = letra; i < Math.min(this.tamanho, letra + 40); i++) {
      const caixa = [...this.faixaDeTexto(i, i + 1).getClientRects()].find((c) => c.width > 0);
      if (caixa) return Math.floor((caixa.left - inicio + 1) / this.passo);
    }
    return this.paginas - 1;
  }

  private primeiraLetra(p: number) {
    if (p <= 0) return 0;
    let [a, b] = [0, Math.max(0, this.tamanho - 1)];
    while (a < b) { const m = (a + b) >> 1; if (this.paginaDaLetra(m) >= p) b = m; else a = m + 1; }
    return a;
  }

  async virar(sentido: 1 | -1) {
    if (this.ocupado) return true;
    this.ocupado = true;
    try {
      const p = this.pagina + sentido;
      if (p >= 0 && p < this.paginas) {
        this.pagina = p;
        this.letra = this.primeiraLetra(p);
        this.avisar();
        await deslizar(this.faixa, -p * this.passo);
        return true;
      }
      let c = this.capitulo + sentido;
      if (c < 0 || c >= this.livro.pesos.length) { await this.soltar(); return false; }
      const vez = this.vez;
      await deslizar(this.faixa, -(this.pagina + sentido) * this.passo);
      if (vez !== this.vez) return true;
      this.faixa.style.visibility = "hidden";
      await this.carregar(c);
      while (!this.temConteudo() && c + sentido >= 0 && c + sentido < this.livro.pesos.length) await this.carregar(c += sentido);
      const alvo = sentido === 1 ? 0 : this.paginas - 1;
      this.letra = this.primeiraLetra(alvo);
      this.mostrar(alvo);
      this.faixa.style.transform = `translateX(${(sentido - alvo) * this.passo}px)`;
      this.faixa.style.visibility = "";
      await deslizar(this.faixa, -alvo * this.passo);
      return true;
    } finally { this.faixa.style.visibility = ""; this.ocupado = false; }
  }

  arrastar(dx: number) { if (!this.ocupado) this.faixa.style.transform = `translateX(${dx - this.pagina * this.passo}px)`; }
  async soltar() { await deslizar(this.faixa, -this.pagina * this.passo); }

  async refazer() {
    if (this.ocupado || !this.atual) return;
    this.medir();
    this.mostrar(this.paginaDaLetra(this.letra));
    this.pintar();
  }

  destruir() {
    this.vez++;
    this.atual?.liberar();
    this.faixa.remove();
    super.destruir();
  }

}

type DocPdf = Awaited<ReturnType<Awaited<ReturnType<typeof carregarPdfjs>>["getDocument"]>["promise"]>;
type PaginaPdf = Awaited<ReturnType<DocPdf["getPage"]>>;

export class MotorPdf extends MotorComTexto {
  zoom = 1;
  private folha = document.createElement("div");
  /** O texto do PDF, transparente e por cima do desenho. */
  private camada = document.createElement("div");
  private pinca: { x: number; y: number; fx: number; fy: number } | null = null;

  protected get raiz() { return this.camada; }
  protected get moldura() { return this.camada.parentElement ?? this.folha; }
  protected blocoDe() { return this.camada; }

  /**
   * Copia o pedaço da página para dentro da caixa, já tingido: as letras continuam pretas em cima da cor.
   * Não usa mix-blend-mode, que alguns celulares ignoram, e aí a cor tapa a palavra.
   */
  protected decorar(caixa: HTMLElement, lugar: DOMRect, cor: string) {
    const folha = this.moldura.querySelector<HTMLCanvasElement>(":scope > canvas");
    const ctx = document.createElement("canvas").getContext("2d");
    if (!folha || !ctx) { caixa.style.opacity = "0.4"; return; }
    const r = folha.getBoundingClientRect();
    const escala = folha.width / r.width;
    const [l, a] = [Math.max(1, Math.round(lugar.width * escala)), Math.max(1, Math.round(lugar.height * escala))];
    ctx.canvas.width = l;
    ctx.canvas.height = a;
    ctx.fillStyle = cor;
    ctx.fillRect(0, 0, l, a);
    ctx.globalCompositeOperation = "multiply";
    ctx.drawImage(folha, (lugar.left - r.left) * escala, (lugar.top - r.top) * escala, l, a, 0, 0, l, a);
    caixa.append(ctx.canvas);
  }

  private pagina = 1;
  private vez = 0;
  private ocupado = false;
  private tarefa: { cancel(): void } | null = null;

  constructor(private palco: HTMLElement, private doc: DocPdf, private fechar: () => void, private aoMudar: (v: Vista) => void) {
    super();
    this.folha.className = "leitor-folha";
    palco.replaceChildren(this.folha);
  }

  async abrir(posicao: string | null) {
    this.pagina = Math.min(this.doc.numPages, Math.max(1, lerPosicao(posicao)[0]));
    await this.desenhar();
    this.avisar();
  }

  private avisar() {
    const total = this.doc.numPages;
    this.aoMudar({ posicao: String(this.pagina), progresso: this.pagina === total ? 1 : (this.pagina - 1) / total, pagina: this.pagina, total });
  }

  private async desenhar() {
    const vez = ++this.vez;
    this.tarefa?.cancel();
    const pagina = await this.doc.getPage(this.pagina);
    if (vez !== this.vez) return;
    const base = pagina.getViewport({ scale: 1 });
    const cabe = Math.min(this.palco.clientWidth / base.width, this.palco.clientHeight / base.height) * this.zoom;
    // Tela nítida, com um teto para não estourar a memória do celular.
    const nitidez = Math.min(devicePixelRatio, 2, Math.sqrt(12e6 / (base.width * base.height * cabe * cabe)));
    const viewport = pagina.getViewport({ scale: cabe * nitidez });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    canvas.style.width = `${base.width * cabe}px`;
    canvas.style.height = `${base.height * cabe}px`;
    const tarefa = pagina.render({ canvas, viewport });
    this.tarefa = tarefa;
    try { await tarefa.promise; } catch (e) { if (vez === this.vez) throw e; return; }
    if (vez !== this.vez) return;
    const papel = document.createElement("div");
    papel.className = "leitor-papel";
    const camada = document.createElement("div");
    camada.className = "leitor-camada";
    camada.style.setProperty("--total-scale-factor", String(cabe));
    papel.append(canvas, camada);
    this.folha.replaceChildren(papel);
    this.camada = camada;
    this.capitulo = this.pagina;
    this.mapear();
    // O desenho já está na tela; o texto para grifar chega logo depois.
    this.escrever(pagina, camada, cabe, vez).catch(() => {});
  }

  private async escrever(pagina: PaginaPdf, camada: HTMLElement, escala: number, vez: number) {
    const [{ TextLayer }, textContentSource] = await Promise.all([carregarPdfjs(), pagina.getTextContent()]);
    if (vez !== this.vez) return;
    await new TextLayer({ textContentSource, container: camada, viewport: pagina.getViewport({ scale: escala }) }).render();
    if (vez !== this.vez) return;
    // Fim de linha conta como espaço, senão as palavras grudam.
    camada.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));
    this.mapear();
    this.pintar();
  }

  /** Enquanto os dedos se mexem, só estica o que já está na tela. */
  pincar(fator: number, x: number, y: number) {
    const papel = this.folha.firstElementChild;
    if (!papel || this.ocupado) return;
    if (!this.pinca) {
      const [r, f] = [papel.getBoundingClientRect(), this.folha.getBoundingClientRect()];
      this.pinca = { x, y, fx: (x - r.left) / r.width, fy: (y - r.top) / r.height };
      this.folha.style.transformOrigin = `${x - f.left}px ${y - f.top}px`;
    }
    this.folha.style.transform = `translate(${x - this.pinca.x}px, ${y - this.pinca.y}px) scale(${fator})`;
  }

  /** Soltou: redesenha nítido, com o mesmo ponto embaixo dos dedos. */
  async aproximar(zoom: number, x: number, y: number) {
    const p = this.pinca;
    this.pinca = null;
    this.zoom = zoom;
    await this.desenhar();
    this.folha.style.transform = this.folha.style.transformOrigin = "";
    const r = this.folha.firstElementChild?.getBoundingClientRect();
    if (p && r) this.palco.scrollBy(r.left + p.fx * r.width - x, r.top + p.fy * r.height - y);
  }

  async virar(sentido: 1 | -1) {
    if (this.ocupado) return true;
    const p = this.pagina + sentido;
    if (p < 1 || p > this.doc.numPages) { await this.soltar(); return false; }
    this.ocupado = true;
    try {
      const l = this.palco.clientWidth + 40;
      await deslizar(this.folha, -sentido * l);
      this.pagina = p;
      this.avisar();
      await this.desenhar();
      this.palco.scrollTo(0, 0);
      this.folha.style.transform = `translateX(${sentido * l}px)`;
      await deslizar(this.folha, 0);
      return true;
    } finally { this.folha.style.transform = ""; this.ocupado = false; }
  }

  arrastar(dx: number) { if (!this.ocupado) this.folha.style.transform = `translateX(${dx}px)`; }
  async soltar() { await deslizar(this.folha, 0); this.folha.style.transform = ""; }
  async refazer() { if (!this.ocupado) await this.desenhar(); }
  destruir() { this.vez++; this.tarefa?.cancel(); this.folha.remove(); this.fechar(); super.destruir(); }
}

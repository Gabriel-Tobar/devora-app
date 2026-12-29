// Animação da logo como massa: <devora-massa modo="abertura | carregamento"><svg da logo/></devora-massa>
//
// É um arquivo solto, e não um componente React, de propósito: o carregamento aparece enquanto o servidor ainda
// está respondendo, antes de o React assumir a página. Um elemento próprio do navegador já anima nessa hora.
// As letras vêm do SVG que está dentro do elemento, então a logo continua tendo uma fonte só (logo-tracos.ts).
// Os vídeos da pasta motion/ saem deste mesmo arquivo (motion/gerar.mjs).
(() => {
  // Tudo em unidades da logo: 1000 de largura por 186,4 de altura.
  const VISTA = { x: -200, y: -217, l: 1400, a: 620 };
  const CX = [92, 255, 400, 572, 738, 902];
  const CY = 92;
  const FOLGA = 44;
  const DURACAO = { abertura: 3.3, carregamento: 2.8 };

  /* Curvas -------------------------------------------------------------------------- */
  const prender = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const suave = (a, b, t) => { const x = prender((t - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); };
  const misturar = (a, b, t) => a + (b - a) * t;
  /** Mola de 0 a 1. f = vezes por segundo, z = amortecimento (menor balança mais). */
  const mola = (t, f, z) => {
    if (t <= 0) return 0;
    const w = 2 * Math.PI * f, wd = w * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t));
  };
  /** Tremida que começa e termina em zero. */
  const tremida = (t, f, queda) => (t <= 0 ? 0 : Math.sin(2 * Math.PI * f * t) * Math.exp(-queda * t));

  /* Poses: o que cada letra faz em cada instante --------------------------------------- */
  // m: 0 é letra, 1 é bolinha. b: 0 é inteira, 1 é mordida.
  const MIGALHAS = [
    { de: [470, 12], v: [-60, -250], r: 13, i: 0 }, { de: [452, 24], v: [70, -330], r: 9, i: 0 },
    { de: [566, 14], v: [90, -300], r: 14, i: 1 }, { de: [512, 38], v: [-120, -260], r: 11, i: 1 }, { de: [545, 26], v: [-15, -380], r: 8, i: 1 },
  ];
  const migalhas = (tempos) => MIGALHAS.map(({ de, v, r, i }) => {
    const u = tempos[i];
    if (u <= 0 || u > 0.62) return [0, 0, -99];
    return [de[0] + v[0] * u, de[1] + v[1] * u + 520 * u * u, r * suave(0, 0.08, u) * (1 - suave(0.22, 0.6, u))];
  });

  function abertura(t) {
    const mordidas = [2.02, 2.26];
    const espalhar = mola(t - 1.02, 1.15, 0.68);
    const aperto = suave(0.72, 1.0, t) * (1 - suave(1.0, 1.2, t));
    const letras = CX.map((cx, i) => {
      const lado = Math.abs(i - 2.5);
      // Seis pedaços chegam girando e viram uma massa só.
      const junto = suave(0.02 + i * 0.035, 0.74 + i * 0.02, t);
      const ang = (i / 6) * Math.PI * 2 - 1.2 + junto * 2.6;
      const raio = 215 * (1 - junto);
      const x0 = 500 + Math.cos(ang) * raio * 1.25 - cx;
      const y0 = Math.sin(ang) * raio * 0.8;
      const nasce = mola(t + 0.06 - i * 0.03, 1.9, 0.66);
      const molde = mola(t - 1.3 - lado * 0.055, 1.35, 0.6);
      const estica = tremida(t - 1.02, 1.5, 4.2) * (0.35 + lado * 0.12);
      const b = i === 2 ? mola(t - mordidas[0], 2.3, 0.45) : i === 3 ? mola(t - mordidas[1], 2.3, 0.45) : 1;
      const susto = [2, 3].reduce((s, j, k) => s + tremida(t - mordidas[k] - Math.abs(i - j) * 0.035, 2.6, 6.5) * 0.13 / (1 + Math.abs(i - j) * 1.5), 0);
      const sx = 1 - aperto * 0.16 + estica * 0.55 + susto;
      const sy = 1 + aperto * 0.2 - estica * 0.4 - susto;
      return {
        x: misturar(x0, 0, espalhar), y: misturar(y0, 0, espalhar) + (sy < 1 || molde > 0.5 ? (1 - sy) * 82 * prender(molde) : 0),
        sx, sy, g: 0, m: Math.max(-0.06, 1 - molde), b,
        r: misturar(-40, misturar(misturar(36, 84, junto), 50, prender(espalhar)), nasce), // negativo: ainda não nasceu
      };
    });
    return { letras, liga: 110, relevo: misturar(104, 52, prender(espalhar * 1.3)), volume: 1 - suave(2.62, 3.12, t), migalhas: migalhas(mordidas.map((m) => t - m)) };
  }

  function carregamento(t) {
    const T = DURACAO.carregamento;
    t = ((t % T) + T) % T;
    const passo = 0.125;
    const chega = 0.86; // quando a letra volta ao chão, no tempo dela
    const letras = CX.map((_, i) => {
      const u = t - i * passo;
      const fim = 1 - suave(1.35, 1.9, u); // a tremida acaba antes de o ciclo fechar
      const agacha = Math.sin(Math.PI * prender(u / 0.26)) ** 2;
      const v = prender((u - 0.17) / (chega - 0.17));
      const pulo = Math.sin(Math.PI * v) ** 1.25;
      const m = suave(0.08, 0.36, u) * (1 - suave(0.66, 0.98, u));
      const pouso = tremida(u - chega + 0.03, 2.1, 5.2) * fim;
      const morde = i === 2 || i === 3 ? 1 - suave(0.1, 0.3, u) + mola(u - 1.0, 2.2, 0.5) * suave(0.99, 1.0, u) : 1;
      const susto = i === 2 || i === 3 ? tremida(u - 1.0, 2.4, 6) * 0.08 * fim : 0;
      const sx = 1 + agacha * 0.1 - pulo * 0.08 + pouso * 0.22 + susto;
      const sy = 1 - agacha * 0.17 + pulo * 0.12 - pouso * 0.24 - susto;
      return {
        x: Math.sin(Math.PI * 2 * v) * 15, y: -112 * pulo + (1 - sy) * 82 * (1 - m),
        sx, sy, g: Math.sin(Math.PI * 2 * v) * 0.1, m, b: misturar(1, morde, u > 1.6 ? fim : 1), r: 52,
      };
    });
    return { letras, liga: 135, relevo: 52, volume: 1, migalhas: migalhas([2, 3].map((i) => t - i * passo - 1.0)) };
  }
  const POSES = { abertura, carregamento };

  /* Campo de distância: quanto falta para a borda de cada letra ------------------------------ */
  function edt1d(f, n, d, v, z) {
    v[0] = 0; z[0] = -1e20; z[1] = 1e20;
    for (let q = 1, k = 0; q < n; q++) {
      let s;
      do { const r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1);
      k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
    }
    for (let q = 0, k = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k]; d[q] = f[r] + (q - r) * (q - r); }
  }
  function edt(g, l, a) {
    const n = Math.max(l, a), f = new Float64Array(n), d = new Float64Array(n), v = new Uint16Array(n), z = new Float64Array(n + 1);
    for (let x = 0; x < l; x++) { for (let y = 0; y < a; y++) f[y] = g[y * l + x]; edt1d(f, a, d, v, z); for (let y = 0; y < a; y++) g[y * l + x] = d[y]; }
    for (let y = 0; y < a; y++) { for (let x = 0; x < l; x++) f[x] = g[y * l + x]; edt1d(f, l, d, v, z); for (let x = 0; x < l; x++) g[y * l + x] = Math.sqrt(d[x]); }
  }
  /** Desfoque (três médias seguidas), para a luz correr macia, sem quina. */
  function amaciar(g, l, a, raio) {
    const linha = new Float64Array(Math.max(l, a));
    const passar = (n, ler, gravar) => {
      for (let i = 0; i < n; i++) linha[i] = ler(i);
      let soma = 0;
      for (let i = -raio; i <= raio; i++) soma += linha[prender(i, 0, n - 1)];
      for (let i = 0; i < n; i++) { gravar(i, soma / (raio * 2 + 1)); soma += linha[Math.min(n - 1, i + raio + 1)] - linha[Math.max(0, i - raio)]; }
    };
    for (let vez = 0; vez < 3; vez++) {
      for (let y = 0; y < a; y++) passar(l, (x) => g[y * l + x], (x, v) => { g[y * l + x] = v; });
      for (let x = 0; x < l; x++) passar(a, (y) => g[y * l + x], (y, v) => { g[y * l + x] = v; });
    }
  }
  // V e O antes da mordida: a letra mais o pedaço que falta nela.
  const INTEIRAS = {
    2: "M400 8.4H488Q500 8.4 496 20L472 92L440 80L400 60Z",
    3: "M484 93.5A89.5 88 0 1 0 663 93.5A89.5 88 0 1 0 484 93.5ZM561.5 92A21 23 0 1 0 603.5 92A21 23 0 1 0 561.5 92Z",
  };
  function camposDasLetras(tracos, grao) {
    const L = Math.ceil((1000 + FOLGA * 2) / grao), A = Math.ceil((186.4 + FOLGA * 2) / grao);
    // Duas exatas (o contorno) e duas macias (a luz).
    const dados = Array.from({ length: 4 }, () => new Float32Array(L * A * 4));
    const caixas = [];
    const tela = document.createElement("canvas");
    const c = tela.getContext("2d", { willReadFrequently: true });
    const medir = document.createElementNS("http://www.w3.org/2000/svg", "path");
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.style.cssText = "position:absolute;width:0;height:0;visibility:hidden";
    svg.append(medir); document.body.append(svg);
    [0, 1, 2, 3, 4, 5, 2, 3].forEach((i, canal) => {
      const inteira = canal > 5;
      medir.setAttribute("d", tracos[i]);
      const k = medir.getBBox();
      const extra = i === 2 ? 24 : 0;
      const x0 = Math.floor((k.x - FOLGA + FOLGA) / grao), x1 = Math.min(L, Math.ceil((k.x + k.width + extra + FOLGA * 2) / grao));
      const l = x1 - x0;
      tela.width = l; tela.height = A;
      c.setTransform(1 / grao, 0, 0, 1 / grao, FOLGA / grao - x0, FOLGA / grao);
      c.fill(new Path2D(tracos[i]), "evenodd");
      if (inteira) c.fill(new Path2D(INTEIRAS[i]), "evenodd");
      const px = c.getImageData(0, 0, l, A).data;
      const fora = new Float64Array(l * A), dentro = new Float64Array(l * A);
      for (let p = 0; p < l * A; p++) {
        const alfa = px[p * 4 + 3] / 255;
        fora[p] = alfa === 1 ? 0 : alfa === 0 ? 1e20 : Math.max(0, 0.5 - alfa) ** 2;
        dentro[p] = alfa === 0 ? 0 : alfa === 1 ? 1e20 : Math.max(0, alfa - 0.5) ** 2;
      }
      edt(fora, l, A); edt(dentro, l, A);
      const d = fora.map((f, p) => (f - dentro[p]) * grao);
      const guardar = (alvo) => { for (let y = 0; y < A; y++) for (let x = 0; x < l; x++) alvo[(y * L + x0 + x) * 4 + (canal & 3)] = d[y * l + x]; };
      guardar(dados[canal >> 2]);
      amaciar(d, l, A, Math.round(7 / grao));
      guardar(dados[2 + (canal >> 2)]);
      if (!inteira) caixas.push([(x0 + 1) * grao - FOLGA, grao - FOLGA, (x1 - 1) * grao - FOLGA, (A - 1) * grao - FOLGA]);
    });
    svg.remove();
    return { dados, caixas, L, A, grao };
  }

  /* Desenho ------------------------------------------------------------------------------- */
  const VERTICE = `#version 300 es
  void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0, 1); }`;
  const FRAGMENTO = `#version 300 es
  precision highp float;
  uniform sampler2D u_a, u_b, u_c, u_d;
  uniform vec4 u_vista; uniform vec2 u_tela, u_tex;
  uniform vec4 u_caixa[6], u_pos[6], u_forma[6];
  uniform vec3 u_mig[5]; uniform float u_giro[6], u_mordida[6]; uniform float u_liga, u_volume, u_relevo;
  out vec4 cor;

  float juntar(float a, float b, float k){ k = max(k, .001); float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }

  float escolher(int i, vec4 A, vec4 B){
    if (i == 2) return mix(B.z, A.z, u_mordida[2]);
    if (i == 3) return mix(B.w, A.w, u_mordida[3]);
    return i == 0 ? A.x : i == 1 ? A.y : i == 4 ? B.x : B.y;
  }

  // x: distância até a borda. y: a mesma distância amaciada, que faz o relevo. z: quanto ali é bolinha.
  vec3 massa(vec2 p, bool comMigalhas){
    vec2 d = vec2(1e4); float peso = 0., soma = 0., antes = 0.;
    for (int i = 0; i < 6; i++) {
      vec4 o = u_pos[i], f = u_forma[i];
      float cg = cos(u_giro[i]), sg = sin(u_giro[i]);
      vec2 e = p - o.xy - o.zw; e = vec2(cg * e.x + sg * e.y, -sg * e.x + cg * e.y);
      vec2 q = e / f.xy, mundo = q + o.xy;
      vec2 dentro = clamp(mundo, u_caixa[i].xy, u_caixa[i].zw), uv = (dentro + ${FOLGA}.) / u_tex;
      float fora = length(mundo - dentro), l = length(q), m = clamp(f.w, 0., 1.);
      float macia = escolher(i, texture(u_c, uv), texture(u_d, uv));
      float exata = escolher(i, texture(u_a, uv), texture(u_b, uv));
      // Enquanto derrete, o contorno também é o macio: nada de ponta.
      exata = mix(exata, macia - 1.5, smoothstep(0., .3, m));
      float r = f.z, miolo = max(r, 1.) * .45;
      vec2 di = mix(vec2(exata, macia) + fora, vec2(l - r, sqrt(l * l + miolo * miolo) - max(r, 1.) * 1.1), vec2(f.w, m)) * min(f.x, f.y);
      float k = u_liga * m * antes + 34. * smoothstep(0., .5, max(m, antes));
      d = i == 0 ? di : vec2(juntar(d.x, di.x, k), juntar(d.y, di.y, max(k, 7.)));
      antes = m;
      float w = exp(-max(di.x + 30., 0.) / 14.); peso += w; soma += w * m;
    }
    if (comMigalhas) for (int i = 0; i < 5; i++) if (u_mig[i].z > 0.) {
      float l = length(p - u_mig[i].xy), r = u_mig[i].z;
      d = vec2(juntar(d.x, l - r, 16.), juntar(d.y, sqrt(l * l + r * r * .2) - r * 1.1, 16.));
    }
    return vec3(d, peso > 1e-6 ? soma / peso : 0.);
  }

  void main(){
    vec2 p = u_vista.xy + vec2(gl_FragCoord.x, u_tela.y - gl_FragCoord.y) / u_tela * u_vista.zw;
    float px = u_vista.z / u_tela.x;
    vec3 c = massa(p, true);
    float d = c.x;
    // Sombra morna, embaixo da massa.
    float sombra = u_volume * .2 * pow(smoothstep(46., -46., massa(p - vec2(0., 34.), false).x), 1.5);
    vec4 fundo = vec4(vec3(.68, .2, .04) * sombra, sombra);
    float cobre = clamp(.5 - d / px, 0., 1.);
    if (cobre <= 0.) { cor = fundo; return; }

    vec2 e = vec2(2.5, 0.);
    vec2 n = vec2(massa(p + e.xy, true).y - massa(p - e.xy, true).y, massa(p + e.yx, true).y - massa(p - e.yx, true).y) / 5.;
    float s = 1. - clamp(-c.y / mix(27., u_relevo, c.z), 0., 1.);
    n *= s * (1.6 - .6 * s);                    // cheio no topo, curvo na beira
    n /= max(1., length(n) / .97);
    vec3 N = vec3(n, sqrt(1. - dot(n, n)));
    vec3 Lz = normalize(vec3(-.42, -.68, .75));
    float luz = dot(N, Lz) - Lz.z;              // zero de frente: ali a cor é exatamente a da marca
    vec3 base = vec3(1., .353, .122);
    vec3 tom = mix(base, vec3(1., .62, .40), smoothstep(0., .3, luz) * .8);
    tom = mix(tom, vec3(.86, .22, .03), smoothstep(0., -1., luz) * .85);
    float volta = pow(clamp(dot(N, normalize(vec3(.35, .9, .12))), 0., 1.), 3.);
    tom += vec3(.26, .13, .05) * volta;         // luz que volta do chão claro
    vec3 H = normalize(Lz + vec3(0., 0., 1.));
    float brilho = pow(clamp(dot(N, H), 0., 1.), 70.) * smoothstep(.02, .16, luz);
    tom = mix(tom, vec3(1., .96, .92), brilho * .62);
    tom = mix(base, tom, u_volume);
    cor = vec4(tom, 1.) * cobre + fundo * (1. - cobre);
  }`;

  function criarMotor(tela, tracos, grao) {
    const gl = tela.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false });
    if (!gl) return null;
    const programa = gl.createProgram();
    for (const [tipo, fonte] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, FRAGMENTO]]) {
      const s = gl.createShader(tipo); gl.shaderSource(s, fonte); gl.compileShader(s); gl.attachShader(programa, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.warn("massa:", gl.getShaderInfoLog(s));
    }
    gl.linkProgram(programa);
    if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return null;
    gl.useProgram(programa);
    gl.bindVertexArray(gl.createVertexArray());
    const campos = camposDasLetras(tracos, grao);
    campos.dados.forEach((dado, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      // RGBA16F: com precisão de sobra e filtro linear em qualquer aparelho.
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, campos.L, campos.A, 0, gl.RGBA, gl.FLOAT, dado);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    });
    const u = (n) => gl.getUniformLocation(programa, n);
    const U = Object.fromEntries(["u_a", "u_b", "u_c", "u_d", "u_vista", "u_tela", "u_tex", "u_caixa", "u_pos", "u_forma", "u_mig", "u_giro", "u_mordida", "u_liga", "u_volume", "u_relevo"].map((n) => [n, u(n)]));
    ["u_a", "u_b", "u_c", "u_d"].forEach((n, i) => gl.uniform1i(U[n], i));
    gl.uniform4f(U.u_vista, VISTA.x, VISTA.y, VISTA.l, VISTA.a);
    gl.uniform2f(U.u_tex, campos.L * grao, campos.A * grao);
    gl.uniform4fv(U.u_caixa, campos.caixas.flat());
    return {
      desenhar(pose, volume = 1) {
        gl.viewport(0, 0, tela.width, tela.height);
        gl.uniform2f(U.u_tela, tela.width, tela.height);
        gl.uniform4fv(U.u_pos, pose.letras.flatMap((l, i) => [CX[i], CY, l.x, l.y]));
        gl.uniform4fv(U.u_forma, pose.letras.flatMap((l) => [l.sx, l.sy, l.r, l.m]));
        gl.uniform1fv(U.u_mordida, pose.letras.map((l) => l.b));
        gl.uniform1fv(U.u_giro, pose.letras.map((l) => l.g));
        gl.uniform3fv(U.u_mig, pose.migalhas.flat());
        gl.uniform1f(U.u_liga, pose.liga);
        gl.uniform1f(U.u_relevo, pose.relevo);
        gl.uniform1f(U.u_volume, pose.volume * volume);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      soltar() { gl.getExtension("WEBGL_lose_context")?.loseContext(); },
    };
  }
  /* Elemento ------------------------------------------------------------------------------ */
  const ESTILO = `
    :host { display: block; position: relative; flex: none; }
    canvas {
      position: absolute; left: ${VISTA.x / 10}%; width: ${VISTA.l / 10}%; top: ${(VISTA.y / 186.4) * 100}%; height: ${(VISTA.a / 186.4) * 100}%;
      pointer-events: none;
    }
    canvas[hidden] { display: none; }
    div.oculta { opacity: 0; }
    /* Sem WebGL ou com movimento reduzido: a logo parada, só respirando. */
    div.simples { animation: respirar 2.4s ease-in-out infinite; }
    @keyframes respirar { 50% { opacity: .45; } }`;
  const raiz = document.documentElement;
  const aberturaNaTela = () => raiz.dataset.abertura !== undefined;

  class DevoraMassa extends HTMLElement {
    connectedCallback() {
      if (!this.shadowRoot) {
        this.attachShadow({ mode: "open" }).innerHTML = `<style>${ESTILO}</style><div><slot></slot></div><canvas hidden></canvas>`;
        this.caixa = this.shadowRoot.querySelector("div"); // em volta da logo parada
      }
      this.modo = this.getAttribute("modo");
      if (this.modo === "abertura" && !aberturaNaTela()) return;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        if (this.modo === "carregamento") this.caixa.className = "simples";
        return;
      }
      // Na abertura a logo só pode aparecer no fim.
      if (this.modo === "abertura") this.caixa.className = "oculta";
      this.quadro = requestAnimationFrame((t) => this.andar(t));
    }

    disconnectedCallback() {
      cancelAnimationFrame(this.quadro);
      this.motor?.soltar();
      this.motor = this.tempo = undefined;
      this.shadowRoot.querySelector("canvas").replaceWith(Object.assign(document.createElement("canvas"), { hidden: true }));
      this.caixa.className = "";
    }

    andar(agora) {
      this.quadro = requestAnimationFrame((t) => this.andar(t));
      // O carregamento espera a abertura sair: as duas usam a mesma logo, no mesmo lugar.
      if (this.modo === "carregamento" && aberturaNaTela()) return;
      const tela = this.shadowRoot.querySelector("canvas");
      if (!this.motor) {
        const tracos = [...this.querySelectorAll("path")].map((p) => p.getAttribute("d"));
        if (tracos.length < CX.length) return; // o HTML ainda está chegando
        const largura = this.clientWidth * (VISTA.l / 1000) * Math.min(devicePixelRatio, 2);
        tela.width = Math.round(largura);
        tela.height = Math.round((largura * VISTA.a) / VISTA.l);
        this.motor = criarMotor(tela, tracos, 1.5);
        if (!this.motor) {
          cancelAnimationFrame(this.quadro);
          this.caixa.className = this.modo === "carregamento" ? "simples" : "";
          if (this.modo === "abertura") setTimeout(sairDaAbertura, 900);
          return;
        }
        return; // o preparo gastou este quadro; o tempo conta a partir do próximo
      }
      // Um engasgo do aparelho atrasa a animação, mas não pula um pedaço dela.
      this.tempo = this.tempo === undefined ? 0 : this.tempo + Math.min(agora - this.ultimo, 100) / 1000;
      // Aparelho fraco: seis quadros lentos seguidos e o desenho passa a ter menos pontos.
      this.lentos = agora - this.ultimo > 28 ? (this.lentos ?? 0) + 1 : 0;
      if (this.lentos >= 6 && tela.width > this.clientWidth * 0.7) {
        tela.width = Math.round(tela.width * 0.65);
        tela.height = Math.round(tela.height * 0.65);
        this.lentos = 0;
      }
      this.ultimo = agora;
      const t = this.tempo;
      if (this.modo === "abertura" && t >= DURACAO.abertura) {
        cancelAnimationFrame(this.quadro);
        this.caixa.className = "";
        tela.hidden = true;
        sairDaAbertura();
        return;
      }
      // O volume cresce no começo, para sair da logo chapada sem salto.
      this.motor.desenhar(POSES[this.modo](t), this.modo === "carregamento" ? suave(0, 0.45, t) : 1);
      tela.hidden = false;
      this.caixa.className = "oculta";
    }
  }

  function sairDaAbertura() {
    if (raiz.dataset.abertura !== "entrando") return;
    raiz.dataset.abertura = "saindo";
    setTimeout(() => { delete raiz.dataset.abertura; }, 420); // igual à transição em globals.css
  }
  if (aberturaNaTela()) {
    // Tocar ou apertar uma tecla pula a abertura.
    addEventListener("pointerdown", sairDaAbertura, { once: true });
    addEventListener("keydown", sairDaAbertura, { once: true });
    setTimeout(sairDaAbertura, 6000); // teto, por mais lento que seja o aparelho
  }

  window.devoraMassa = { criarMotor, POSES, DURACAO, VISTA };
  customElements.define("devora-massa", DevoraMassa);
})();

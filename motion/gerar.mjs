// Gera os vídeos da logo com o mesmo motor do app (public/massa.js).
//   node motion/gerar.mjs            todos os vídeos
//   node motion/gerar.mjs abertura-vertical   só esse
//   node motion/gerar.mjs --folha D  só uma folha de quadros por animação, na pasta D, para conferir
import { spawn } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const FUNDO = "#F6F5F2";
const QPS = 60;
const VIDEOS = [
  { nome: "abertura-horizontal", modo: "abertura", l: 1920, a: 1080, logo: 1040, segura: 1.2 },
  { nome: "abertura-vertical", modo: "abertura", l: 1080, a: 1920, logo: 740, segura: 1.2 },
  { nome: "carregamento-horizontal", modo: "carregamento", l: 1920, a: 1080, logo: 820 },
  { nome: "carregamento-vertical", modo: "carregamento", l: 1080, a: 1920, logo: 660 },
];

const fonte = await readFile("src/componentes/logo-tracos.ts", "utf8");
const tracos = [...fonte.matchAll(/^\s+"(M[^"]+)",?$/gm)].map((m) => m[1]);
if (tracos.length !== 6) throw new Error("Esperava seis letras em logo-tracos.ts");

const navegador = await chromium.launch({ args: ["--use-angle=default", "--enable-gpu", "--ignore-gpu-blocklist"] });
const pagina = await navegador.newPage();
pagina.on("console", (m) => console.log("navegador:", m.text()));
pagina.on("pageerror", (e) => { throw e; });
await pagina.setContent("<!doctype html><body></body>");
await pagina.addScriptTag({ path: "public/massa.js" });

async function preparar({ modo, l, a, logo }) {
  return pagina.evaluate(({ modo, l, a, logo, tracos, FUNDO }) => {
    const { criarMotor, POSES, DURACAO, VISTA } = window.devoraMassa;
    window.motor?.soltar();
    const gl = document.createElement("canvas");
    gl.width = Math.round((logo * VISTA.l) / 1000);
    gl.height = Math.round((gl.width * VISTA.a) / VISTA.l);
    window.motor = criarMotor(gl, tracos, 0.75);
    if (!window.motor) throw new Error("Sem WebGL2");
    const tela = document.createElement("canvas");
    tela.width = l; tela.height = a;
    const c = tela.getContext("2d");
    window.quadro = async (t) => {
      window.motor.desenhar(POSES[modo](Math.min(t, DURACAO[modo])));
      c.fillStyle = FUNDO; c.fillRect(0, 0, l, a);
      c.drawImage(gl, Math.round((l - gl.width) / 2), Math.round(a / 2 + ((VISTA.y - 93.2) * logo) / 1000));
      const b = await new Promise((r) => tela.toBlob(r, "image/png"));
      return new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result.split(",")[1]); f.readAsDataURL(b); });
    };
    return DURACAO[modo];
  }, { modo, l, a, logo, tracos, FUNDO });
}
const quadro = async (t) => Buffer.from(await pagina.evaluate((x) => window.quadro(x), t), "base64");
const ffmpeg = (args) => {
  const p = spawn("ffmpeg", ["-y", "-loglevel", "error", ...args], { stdio: ["pipe", "inherit", "inherit"] });
  return { entrada: p.stdin, fim: new Promise((ok, erro) => p.on("close", (c) => (c ? erro(new Error(`ffmpeg ${c}`)) : ok()))) };
};
const escrever = (s, b) => new Promise((r) => (s.write(b) ? r() : s.once("drain", r)));

const pasta = process.argv[2] === "--folha" ? process.argv[3] : null;
if (pasta) {
  await mkdir(pasta, { recursive: true });
  for (const modo of ["abertura", "carregamento"]) {
    const dura = await preparar({ modo, l: 760, a: 340, logo: 520 });
    const total = 24;
    const f = ffmpeg(["-f", "image2pipe", "-framerate", "1", "-i", "-", "-vf", "tile=4x6:padding=4:color=gray", "-frames:v", "1", `${pasta}/${modo}.png`]);
    for (let i = 0; i < total; i++) await escrever(f.entrada, await quadro((i / (modo === "abertura" ? total - 1 : total)) * dura));
    f.entrada.end(); await f.fim;
    await preparar({ modo, l: 1920, a: 1080, logo: 1040 });
    for (const t of modo === "abertura" ? [0.8, 1.5, 2.1] : [0.6, 0.95]) await writeFile(`${pasta}/${modo}-${t}.png`, await quadro(t));
  }
} else {
  for (const v of VIDEOS.filter((x) => !process.argv[2] || x.nome === process.argv[2])) {
    const dura = await preparar(v);
    const total = Math.round((dura + (v.segura ?? 0)) * QPS);
    const f = ffmpeg(["-f", "image2pipe", "-c:v", "png", "-framerate", String(QPS), "-i", "-",
      "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "14",
      "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", `motion/${v.nome}.mp4`]);
    for (let i = 0; i < total; i++) await escrever(f.entrada, await quadro(i / QPS));
    f.entrada.end(); await f.fim;
    console.log(`motion/${v.nome}.mp4  ${total} quadros`);
  }
}
await navegador.close();

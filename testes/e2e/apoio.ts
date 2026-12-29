import { createClient } from "@supabase/supabase-js";
import { strToU8, zipSync } from "fflate";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";

export type Letra = "A" | "B" | "C";
export const conta = (l: Letra) => ({ email: process.env[`E2E_EMAIL_${l}`]!, senha: process.env[`E2E_SENHA_${l}`]! });
/** Uma conta por tamanho de tela, porque os três rodam ao mesmo tempo. */
export const minhaConta = (): Letra => ({ celular: "A", tablet: "B", laptop: "C" } as const)[test.info().project.name as "celular"];
export const foto = (page: Page, nome: string, inteira = false) =>
  page.screenshot({ path: `capturas/${test.info().project.name}-${nome}.png`, animations: "disabled", fullPage: inteira });

export async function entrar(page: Page, l: Letra) {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(conta(l).email);
  await page.getByLabel("Senha", { exact: true }).fill(conta(l).senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL("/", { timeout: 25_000 }); // com as três baterias juntas, o login do Supabase às vezes demora
  await expect(page.getByRole("heading", { name: "Na fila" })).toBeVisible();
}

// O Supabase limita quantos logins aceita em poucos minutos: cada conta entra uma vez e a sessão é reaproveitada.
const sessoes = new Map<Letra, Awaited<ReturnType<BrowserContext["cookies"]>>>();

/** Frases pintadas na página. `n`: previa, grifo ou grifo="#COR". */
export const marcado = (page: Page, n: string) => page.evaluate((n) => {
  const texto = document.querySelector(".leitor-texto, .leitor-camada")?.textContent ?? ""; // ainda abrindo
  return [...document.querySelectorAll<HTMLElement>(`.leitor-marcas [data-${n}]`)].filter((m) => m.querySelector("i")).map((m) => texto.slice(...m.dataset.trecho!.split("-").map(Number)));
}, n);

/** Como `entrar`, mas só passa pelo formulário na primeira vez. O login em si é testado na etapa 1. */
export async function abrirConta(page: Page, l: Letra) {
  const cookies = sessoes.get(l);
  if (!cookies) {
    await entrar(page, l);
    sessoes.set(l, await page.context().cookies());
    return;
  }
  await page.context().addCookies(cookies);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Na fila" })).toBeVisible();
}

// PNG 20 x 30 azul, para servir de capa e de foto.
export const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAABQAAAAeCAIAAACjcKk8AAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAKElEQVQ4jWMwDl1FNmIY1bxqNMBWjSaSVaMZY9VoYRA6WhiEDs/CAADo7M1P/MjsYQAAAABJRU5ErkJggg==", "base64");
export const CAPA_QUEBRADA = PNG.subarray(0, 60);

export function epub({ autor = "Machado de Assis", drm = false, capa = PNG, capitulos = ["<p>texto</p>".repeat(2000)] } = {}) {
  return Buffer.from(zipSync({
    mimetype: strToU8("application/epub+zip"),
    "META-INF/container.xml": strToU8('<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/livro.opf"/></rootfiles></container>'),
    ...(drm ? { "META-INF/encryption.xml": strToU8('<encryption><EncryptedData><EncryptionMethod Algorithm="http://www.w3.org/2001/04/xmlenc#aes128-cbc"/></EncryptedData></encryption>') } : {}),
    "OEBPS/livro.opf": strToU8(`<package xmlns="http://www.idpf.org/2007/opf" xmlns:dc="http://purl.org/dc/elements/1.1/"><metadata><dc:title>Dom Casmurro</dc:title>${autor ? `<dc:creator>${autor}</dc:creator>` : ""}<dc:subject>Romance</dc:subject></metadata><manifest><item id="c" href="img/capa%20um.png" media-type="image/png" properties="cover-image"/>${capitulos.map((_, i) => `<item id="t${i}" href="t${i}.xhtml" media-type="application/xhtml+xml"/>`).join("")}</manifest><spine>${capitulos.map((_, i) => `<itemref idref="t${i}"/>`).join("")}</spine></package>`),
    "OEBPS/img/capa um.png": new Uint8Array(capa),
    ...Object.fromEntries(capitulos.map((c, i) => [`OEBPS/t${i}.xhtml`, strToU8(`<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>x</title></head><body>${c}</body></html>`)])),
  }));
}

/** `linhas`: texto da primeira página. Sem elas, as páginas saem vazias, como em um livro escaneado. */
export function pdf(linhas: string[] = []) {
  const partes = ["<</Type/Catalog/Pages 2 0 R>>", "<</Type/Pages/Kids[3 0 R 4 0 R]/Count 2>>",
    `<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 300]${linhas.length ? "/Contents 6 0 R/Resources<</Font<</F 7 0 R>>>>" : ""}>>`, "<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 300]>>", "<</Title(Iracema)/Author(Alencar)>>"];
  if (linhas.length) {
    const desenho = `BT /F 11 Tf 16 TL 20 240 Td ${linhas.map((l) => `(${l}) Tj T*`).join(" ")} ET`;
    partes.push(`<</Length ${desenho.length}>>stream\n${desenho}\nendstream `, "<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>");
  }
  let s = "%PDF-1.4\n";
  const pos = partes.map((p, i) => { const o = s.length; s += `${i + 1} 0 obj${p}endobj\n`; return o; });
  const x = s.length;
  s += `xref\n0 ${partes.length + 1}\n0000000000 65535 f \n${pos.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer<</Size ${partes.length + 1}/Root 1 0 R/Info 5 0 R>>\nstartxref\n${x}\n%%EOF`;
  return Buffer.from(s);
}

async function entrarNoBanco(l = minhaConta()) {
  const c = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
  const { email, senha } = conta(l);
  const { data, error } = await c.auth.signInWithPassword({ email, password: senha });
  if (error) throw error;
  return { c, id: data.user.id };
}
let banco: ReturnType<typeof entrarNoBanco> | undefined;

/** Nome e @ de outra conta de teste. */
export async function quemE(l: Letra) {
  const { c, id } = await entrarNoBanco(l);
  const { data, error } = await c.from("membros").select("nome, arroba").eq("id", id).single();
  if (error) throw error;
  return data as { nome: string; arroba: string };
}

export async function limpar() {
  const { c, id } = await (banco ??= entrarNoBanco());
  // A visita do dia já fica contada: o XP não muda no meio de um teste.
  await c.rpc("entrar_hoje");
  // Sair de Devorado antes de apagar devolve o XP do livro.
  await c.from("books").update({ status: "fila" }).eq("user_id", id).eq("status", "devorado");
  await Promise.all([c.from("books").delete().eq("user_id", id), c.from("folders").delete().eq("user_id", id), c.from("recommendations").delete().eq("user_id", id),
    c.from("posts").delete().eq("user_id", id).is("resposta_a", null), // respostas e curtidas saem com a publicação de quem recebeu
    c.from("selos").update({ visto: true }).eq("user_id", id).eq("visto", false), // aviso antigo não entra no meio do teste
    c.from("profiles").update({ bio: "", foto_path: null, preferencias_leitor: {}, pastas_fixas: {}, verificado_em: null }).eq("id", id)]);
  for (const b of ["livros", "capas", "fotos", "publicacoes"]) {
    const { data: arquivos } = await c.storage.from(b).list(id);
    if (arquivos?.length) await c.storage.from(b).remove(arquivos.map((a) => `${id}/${a.name}`));
  }
}

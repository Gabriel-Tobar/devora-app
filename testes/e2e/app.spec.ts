import { expect, test, webkit, type Page } from "@playwright/test";
import sharp from "sharp";
import { abrirConta, conta, epub, foto, limpar, marcado, minhaConta, pdf } from "./apoio";


test.describe.configure({ mode: "serial" });
test.beforeEach(async () => { await limpar(); });
test.afterAll(async () => { await limpar(); });

async function abrirLivro(page: Page, nome: string, buffer: Buffer) {
  await page.goto("/adicionar");
  await page.locator('input[type="file"]').setInputFiles({ name: nome, mimeType: "application/octet-stream", buffer });
  await page.getByLabel("Gênero").fill("Romance");
  if (nome.endsWith("epub")) await page.getByLabel("Páginas").fill("100");
  await page.getByRole("button", { name: "Salvar livro" }).click();
  await page.getByRole("link", { name: "Ler agora" }).click();
  await expect(page.locator(".leitor-camada span, .leitor-texto p").first()).toBeAttached();
  await page.waitForTimeout(500);
}
/** Parte escura (letras) e parte colorida de um pedaço da tela. */
async function tinta(imagem: Buffer) {
  const { data } = await sharp(imagem).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let letra = 0, cor = 0;
  for (let i = 0; i < data.length; i += 3) {
    const [maior, menor] = [Math.max(data[i], data[i + 1], data[i + 2]), Math.min(data[i], data[i + 1], data[i + 2])];
    if (maior < 90) letra++; else if (maior - menor > 60) cor++;
  }
  return { letra: letra / (data.length / 3), cor: cor / (data.length / 3) };
}

for (const motor of ["chromium", "webkit"] as const)
  test(`a palavra continua legível embaixo da cor (${motor})`, async ({ page: comum, baseURL }) => {
    test.skip(motor === "webkit" && test.info().project.name !== "celular", "o iPhone é celular");
    const navegador = motor === "webkit" ? await webkit.launch() : null;
    const page = navegador ? await navegador.newPage({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3, locale: "pt-BR" }) : comum;
    if (navegador) {
      await page.addInitScript(() => localStorage.setItem("abertura", "nao"));
      await page.goto("/login");
      await page.getByLabel("E-mail").fill(conta("A").email);
      await page.getByLabel("Senha", { exact: true }).fill(conta("A").senha);
      await page.getByRole("button", { name: "Entrar" }).tap();
      await expect(page.getByRole("heading", { name: "Na fila" })).toBeVisible();
    } else await abrirConta(page, minhaConta());
    for (const [nome, buffer] of [["iracema.pdf", pdf(["Verdes mares bravios da minha", "terra natal."])], ["dom.epub", epub({ capitulos: ["<p>Uma frase para ler com calma.</p>"] })]] as const) {
      await abrirLivro(page, nome, buffer);
      const alvo = (await page.locator(".leitor-camada span, .leitor-texto p").first().boundingBox())!;
      const clip = { x: alvo.x, y: alvo.y + 1, width: Math.min(alvo.width, 200), height: Math.min(alvo.height - 2, 26) };
      const antes = await tinta(await page.screenshot({ clip }));
      await page.mouse.move(alvo.x + 20, alvo.y + 10);
      await page.mouse.down();
      await page.waitForTimeout(650);
      const durante = await tinta(await page.screenshot({ clip, path: `capturas/${test.info().project.name}-legivel-${motor}-${nome}.png` }));
      await page.mouse.up();
      expect(antes.letra, nome).toBeGreaterThan(0.03);
      expect(durante.cor, nome).toBeGreaterThan(0.4);
      expect(durante.letra, nome).toBeGreaterThan(antes.letra * 0.75);
    }
    await navegador?.close();
  });

test("no toque, um balão mostra as palavras que o dedo cobre", async ({ page }) => {
  test.skip(test.info().project.name === "laptop", "só em tela de toque");
  await abrirConta(page, minhaConta());
  await abrirLivro(page, "dom.epub", epub({ capitulos: [`<p>Antes.</p>${"<p>Uma frase para ler com calma e sem pressa nenhuma.</p>".repeat(8)}`] }));
  const cdp = await page.context().newCDPSession(page);
  const dedo = (type: "touchStart" | "touchMove" | "touchEnd", x = 0, y = 0) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const c = (await page.locator(".leitor-texto p").nth(4).boundingBox())!;
  await dedo("touchStart", c.x + 15, c.y + 14);
  await page.waitForTimeout(600);
  await expect(page.locator(".leitor-balao")).toContainText("Uma frase");
  for (let i = 1; i <= 6; i++) await dedo("touchMove", c.x + 15 + i * 25, c.y + 14);
  await expect(page.locator(".leitor-balao")).toContainText((await marcado(page, "previa"))[0]);
  await foto(page, "balao");
  await dedo("touchEnd");
  await expect(page.locator(".leitor-balao")).toHaveCount(0);
  await expect(page.getByRole("dialog", { name: "Grifar" })).toBeVisible();
});

test("livro: remove grifo e anotação, e cancelar não remove", async ({ page }) => {
  await abrirConta(page, minhaConta());
  await abrirLivro(page, "dom.epub", epub({ capitulos: ["<p>Uma frase para ler com calma.</p>"] }));
  const c = (await page.locator(".leitor-texto p").first().boundingBox())!;
  await page.mouse.move(c.x + 20, c.y + 14); await page.mouse.down(); await page.waitForTimeout(600); await page.mouse.up();
  await page.getByRole("dialog").getByRole("button", { name: "Anotar" }).click();
  await page.getByRole("textbox").fill("Bonito isso.");
  await page.getByRole("button", { name: "Salvar anotação" }).click();
  await expect(page.getByText("Anotação salva.")).toBeVisible();

  const ler = page.url(), livro = ler.replace(/\/ler$/, "");
  await page.goto(livro);
  await expect(page.locator(".grifos li")).toHaveCount(1);
  await page.getByRole("button", { name: /Remover grifo/ }).click();
  await foto(page, "livro-remover", true);
  await page.getByRole("button", { name: "Cancelar" }).click();
  await expect(page.locator(".grifos li")).toHaveCount(1);
  await page.getByRole("button", { name: /Remover grifo/ }).click();
  await page.getByRole("button", { name: "Remover", exact: true }).click();
  await expect(page.locator(".grifos li")).toHaveCount(0);
  await expect(page.getByText("Bonito isso.")).toBeVisible(); // a anotação do grifo fica

  await page.goto(ler);
  await expect(page.locator(".leitor-texto p").first()).toBeVisible();
  await page.waitForTimeout(500);
  expect(await marcado(page, "grifo")).toEqual([]);

  await page.goto(livro);
  await page.getByRole("button", { name: /Remover anotação/ }).click();
  await page.getByRole("button", { name: "Remover", exact: true }).click();
  await expect(page.getByText("Bonito isso.")).toHaveCount(0);
});

test("app: dá para instalar, e sem internet abre a tela própria", async ({ page, request }) => {
  const sw = await request.get("/sw.js");
  expect(sw.headers()["content-type"]).toContain("javascript");
  expect(sw.headers()["cache-control"]).toContain("no-cache");
  await abrirConta(page, minhaConta());
  await page.goto("/configuracoes");
  await expect(page.getByRole("heading", { name: "Devora como app" })).toBeVisible();
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  // O navegador convida: o botão instala na hora. Sem convite, mostra o passo a passo.
  await page.evaluate(() => {
    const e = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt: async () => { (window as unknown as { chamou: boolean }).chamou = true; return { outcome: "accepted" }; } });
    dispatchEvent(e);
  });
  await page.getByRole("button", { name: "Instalar app" }).click();
  expect(await page.evaluate(() => (window as unknown as { chamou: boolean }).chamou)).toBe(true);
  await page.getByRole("button", { name: "Como instalar" }).click();
  await expect(page.locator(".instalar-passos li")).toHaveCount(3);
  await foto(page, "instalar");
  // Nada da pessoa fica guardado no aparelho.
  const guardado = await page.evaluate(async () => (await (await caches.open("devora-2")).keys()).map((r) => new URL(r.url).pathname));
  expect(guardado.filter((p) => !p.startsWith("/_next/static/") && !["/sem-internet.html", "/icones/192.png"].includes(p))).toEqual([]);

  await page.context().setOffline(true);
  await page.goto("/estante");
  await expect(page.getByRole("heading", { name: "Sem internet" })).toBeVisible();
  await expect.poll(() => page.locator("img").evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(192);
  await foto(page, "sem-internet-app");
  await page.context().setOffline(false);
  await page.goto("/estante");
  await expect(page.getByRole("heading", { level: 1, name: "Estante" })).toBeVisible();
});

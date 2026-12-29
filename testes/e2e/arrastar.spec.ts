import { expect, test, webkit, type Locator, type Page } from "@playwright/test";
import { abrirConta, conta, epub, foto, limpar, marcado, minhaConta } from "./apoio";

test.describe.configure({ mode: "serial" });
test.beforeEach(async () => { await limpar(); });
test.afterAll(async () => { await limpar(); });

const meio = async (l: Locator) => { await expect(l).toBeVisible(); const c = (await l.boundingBox())!; return { x: c.x + c.width / 2, y: c.y + c.height / 2 }; };

async function adicionar(page: Page) {
  await page.goto("/adicionar");
  await page.locator('input[type="file"]').setInputFiles({ name: "dom.epub", mimeType: "application/epub+zip", buffer: epub({ capitulos: ["<p>Uma frase para ler com calma. Outra frase mais comprida vem logo depois dela.</p>".repeat(3)] }) });
  await page.getByLabel("Páginas").fill("100");
  await page.getByRole("button", { name: "Salvar livro" }).click();
  await expect(page).toHaveURL(/\/livro\//);
}
async function criarPasta(page: Page, nome: string) {
  await page.goto("/estante?nova=1");
  await page.getByLabel("Nome da pasta").fill(nome);
  await page.getByRole("button", { name: "Criar" }).click();
  await expect(page.getByRole("heading", { level: 1, name: nome })).toBeVisible();
}

test("mouse: leva o livro para a pasta da tela, desfaz e tira pela bandeja", async ({ page }) => {
  await abrirConta(page, minhaConta());
  await adicionar(page);
  await criarPasta(page, "Clássicos");
  await page.goto("/estante");
  const livro = page.locator("[data-livro]"), pasta = page.locator(".pasta[data-pasta]");
  await expect(pasta).toContainText("Pasta vazia");
  const levar = async (alvo: Locator, nome: string) => {
    await livro.scrollIntoViewIfNeeded();
    const de = await meio(livro.locator(".capa"));
    await page.mouse.move(de.x, de.y);
    await page.mouse.down();
    await page.mouse.move(de.x + 12, de.y + 4, { steps: 3 });
    await expect(page.locator(".bandeja")).toBeVisible();
    await page.waitForTimeout(300);
    const ate = await meio(alvo);
    await page.mouse.move(ate.x, ate.y, { steps: 8 });
    await expect(alvo).toHaveClass(/recebe/);
    await foto(page, nome);
    await page.mouse.up();
    await expect(page.locator(".bandeja, .levando")).toHaveCount(0);
  };
  await levar(page.locator(".bandeja-pasta", { hasText: "Clássicos" }), "arrastar");
  await expect(page.getByText("Dom Casmurro foi para Clássicos.")).toBeVisible();
  await expect(pasta).toContainText("1 livro");
  await expect(page).toHaveURL("/estante"); // soltar não abre o livro

  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(page.getByText("saiu da pasta")).toBeVisible();
  await expect(pasta).toContainText("Pasta vazia");
  await page.getByRole("button", { name: "Fechar aviso" }).click(); // no celular, ele fica por cima da capa
  await expect(page.locator(".recado")).toHaveCount(0);

  await levar(page.locator(".bandeja-pasta", { hasText: "Clássicos" }), "arrastar-2");
  await expect(pasta).toContainText("1 livro");
  await pasta.click();
  await expect(page.getByRole("heading", { level: 1, name: "Clássicos" })).toBeVisible();
  await levar(page.locator(".bandeja-fora"), "arrastar-fora");
  await expect(page.getByText("Nada por aqui ainda")).toBeVisible();

  // Clique comum continua abrindo o livro.
  await page.goto("/estante");
  await livro.click();
  await expect(page).toHaveURL(/\/livro\//);
});

test("cartão de pasta também recebe, e soltar fora não muda nada", async ({ page }) => {
  test.skip(test.info().project.name !== "laptop", "cartão e livro cabem juntos na tela do laptop");
  await abrirConta(page, minhaConta());
  await adicionar(page);
  await criarPasta(page, "Clássicos");
  await page.goto("/estante");
  const pasta = page.locator(".pasta[data-pasta]");
  for (const [alvo, texto] of [[page.getByRole("heading", { level: 1 }), "Pasta vazia"], [pasta, "1 livro"]] as const) {
    const de = await meio(page.locator("[data-livro] .capa")), ate = await meio(alvo);
    await page.mouse.move(de.x, de.y); await page.mouse.down();
    await page.mouse.move(ate.x, ate.y, { steps: 10 });
    await page.waitForTimeout(100);
    await page.mouse.up();
    await page.waitForTimeout(600);
    await expect(pasta).toContainText(texto);
  }
});

test("dedo: segurar pega o livro; arrastar rápido só rola a tela", async ({ page }) => {
  test.skip(test.info().project.name === "laptop", "só em tela de toque");
  await abrirConta(page, minhaConta());
  await adicionar(page);
  await criarPasta(page, "Clássicos");
  await page.goto("/estante");
  const cdp = await page.context().newCDPSession(page);
  const dedo = (type: "touchStart" | "touchMove" | "touchEnd", x = 0, y = 0) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const capa = page.locator("[data-livro] .capa");
  await capa.scrollIntoViewIfNeeded();
  let de = await meio(capa);
  await dedo("touchStart", de.x, de.y);
  for (let i = 1; i <= 5; i++) await dedo("touchMove", de.x, de.y - i * 14);
  await page.waitForTimeout(450);
  await expect(page.locator(".bandeja")).toHaveCount(0);
  await dedo("touchEnd");
  await page.waitForTimeout(300);

  de = await meio(capa);
  await dedo("touchStart", de.x, de.y);
  await page.waitForTimeout(450);
  await expect(page.locator(".bandeja")).toBeVisible();
  await page.waitForTimeout(300);
  const alvo = page.locator(".bandeja-pasta", { hasText: "Clássicos" });
  const ate = await meio(alvo);
  for (let i = 1; i <= 8; i++) await dedo("touchMove", de.x + ((ate.x - de.x) * i) / 8, de.y + ((ate.y - de.y) * i) / 8);
  await expect(alvo).toHaveClass(/recebe/);
  await foto(page, "arrastar-dedo");
  await dedo("touchEnd");
  await expect(page.getByText("Dom Casmurro foi para Clássicos.")).toBeVisible();
  await expect(page.locator(".pasta[data-pasta]")).toContainText("1 livro");
  await expect(page).toHaveURL("/estante");
});

test("ler agora leva ao livro, com o caminho para baixar", async ({ page }) => {
  await abrirConta(page, minhaConta());
  const titulo = (await page.locator(".mordida h3").textContent())!;
  await page.locator(".mordida").getByRole("button", { name: "Ler agora" }).click();
  await expect(page).toHaveURL(/\/livro\//, { timeout: 20_000 });
  await expect(page.getByRole("heading", { level: 1, name: titulo })).toBeVisible();
  const baixar = page.getByRole("link", { name: /Baixar livro/ });
  await expect(baixar).toHaveAttribute("href", /^https:\/\/(www\.gutenberg\.org|play\.google\.com)\//);
  await expect(baixar).toHaveAttribute("target", "_blank");
  await expect(page.getByRole("link", { name: "Adicionar arquivo" })).toBeVisible();
  await foto(page, "baixar", true);
});

test("grifo aparece colorido enquanto o dedo arrasta", async ({ page }) => {
  await abrirConta(page, minhaConta());
  await adicionar(page);
  await page.getByRole("link", { name: "Ler agora" }).click();
  const p = page.locator(".leitor-texto p").first();
  await expect(p).toBeVisible();
  await page.waitForTimeout(500);
  const c = (await p.boundingBox())!;
  await page.mouse.move(c.x + 15, c.y + 14);
  await page.mouse.down();
  await page.waitForTimeout(550);
  // Segurou: a frase já está pintada, sem painel na frente.
  expect(await marcado(page, "previa")).toEqual(["Uma frase para ler com calma."]);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.mouse.move(c.x + 75, c.y + 14, { steps: 4 });
  const curto = (await marcado(page, "previa"))[0];
  await page.mouse.move(c.x + 170, c.y + 14, { steps: 4 });
  const longo = (await marcado(page, "previa"))[0];
  expect(curto).toMatch(/^Uma/);
  expect(longo.startsWith(curto)).toBe(true);
  expect(longo.length).toBeGreaterThan(curto.length);
  await foto(page, "grifo-ao-vivo");
  await page.mouse.up();
  await expect(page.getByRole("dialog", { name: "Grifar" })).toBeVisible();
  await foto(page, "grifo-painel");
  // A cor entra na hora, mesmo com o servidor lento, e fica como a próxima.
  await page.route("**/livro/**", async (r) => { if (r.request().method() === "POST") await new Promise((f) => setTimeout(f, 1500)); await r.continue(); });
  await page.getByRole("button", { name: "Grifar de verde" }).click();
  await expect.poll(() => marcado(page, 'grifo="#A8E6A1"'), { timeout: 700 }).toEqual([longo]);
  await page.waitForTimeout(2500);
  await page.reload();
  await expect.poll(() => marcado(page, 'grifo="#A8E6A1"')).toEqual([longo]);
});

test("no iPhone a prévia e o grifo aparecem de verdade na tela", async ({ baseURL }) => {
  test.skip(test.info().project.name !== "celular", "é do celular");
  const navegador = await webkit.launch();
  const page = await navegador.newPage({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: "pt-BR" });
  await page.addInitScript(() => localStorage.setItem("abertura", "nao"));
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(conta("A").email);
  await page.getByLabel("Senha", { exact: true }).fill(conta("A").senha);
  await page.getByRole("button", { name: "Entrar" }).tap();
  await expect(page.getByRole("heading", { name: "Na fila" })).toBeVisible();
  await adicionar(page);
  await page.getByRole("link", { name: "Ler agora" }).click();
  const p = page.locator(".leitor-texto p").first();
  await expect(p).toBeVisible();
  await page.waitForTimeout(500);
  const c = (await p.boundingBox())!;
  const recorte = { x: c.x, y: c.y, width: c.width, height: 60 };
  const limpo = await page.screenshot({ clip: recorte });
  await page.mouse.move(c.x + 15, c.y + 14);
  await page.mouse.down();
  await page.waitForTimeout(600);
  const previa = await page.screenshot({ clip: recorte, path: "capturas/iphone-previa.png" });
  expect(previa.equals(limpo)).toBe(false);
  await page.mouse.up();
  await page.getByRole("button", { name: "Grifar de amarelo" }).click();
  await page.waitForTimeout(1200);
  const grifo = await page.screenshot({ clip: recorte, path: "capturas/iphone-grifo.png" });
  expect(grifo.equals(limpo)).toBe(false);
  expect(grifo.equals(previa)).toBe(false);
  await navegador.close();
});

test("a pintura fica em cima da frase certa, em outra página e com outra letra", async ({ page }) => {
  await abrirConta(page, minhaConta());
  await page.goto("/adicionar");
  const capitulo = Array.from({ length: 60 }, (_, i) => `<p>Linha ${i} começa aqui. O resto vem depois, com calma e sem pressa.</p>`).join("");
  await page.locator('input[type="file"]').setInputFiles({ name: "dom.epub", mimeType: "application/epub+zip", buffer: epub({ capitulos: [capitulo] }) });
  await page.getByLabel("Páginas").fill("100");
  await page.getByRole("button", { name: "Salvar livro" }).click();
  await page.getByRole("link", { name: "Ler agora" }).click();
  await expect(page.locator(".leitor-texto p").first()).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(700);
  const alvo = await page.evaluate(() => {
    const palco = document.querySelector(".leitor-palco")!.getBoundingClientRect();
    const i = [...document.querySelectorAll(".leitor-texto p")].findIndex((p) => { const c = p.getClientRects()[0]; return c.left >= palco.left - 1 && c.top > palco.top + 60; });
    const c = document.querySelectorAll(".leitor-texto p")[i].getClientRects()[0];
    return { i, x: c.left + 20, y: c.top + 14 };
  });
  await page.mouse.move(alvo.x, alvo.y);
  await page.mouse.down(); await page.waitForTimeout(600); await page.mouse.up();
  await page.getByRole("button", { name: "Grifar de azul" }).click();
  /** Distância entre a caixa pintada e o começo do parágrafo. */
  const erro = () => page.evaluate((i) => {
    const m = document.querySelector(".leitor-marcas [data-grifo] i")!.getBoundingClientRect(), p = document.querySelectorAll(".leitor-texto p")[i].getClientRects()[0];
    return Math.max(Math.abs(m.left - p.left), Math.abs(m.top + m.height / 2 - p.top - parseFloat(getComputedStyle(document.querySelectorAll(".leitor-texto p")[i]).lineHeight) / 2));
  }, alvo.i);
  expect(await erro()).toBeLessThan(4);
  const paginas = () => page.locator(".leitor-texto").evaluate((e) => e.scrollWidth);
  const antes = await paginas();
  await page.getByRole("button", { name: "Ajustes" }).click();
  for (const nome of ["Aumentar texto", "Diminuir texto"]) for (let i = 0; i < 4; i++) await page.getByRole("button", { name: nome }).click();
  await page.waitForTimeout(400);
  expect(await erro()).toBeLessThan(4);
  expect(await paginas()).toBe(antes);
  await page.getByRole("button", { name: "Fundo: Preto" }).click();
  await page.getByRole("button", { name: "Letra: Clara" }).click();
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
  await foto(page, "grifo-escuro");
});

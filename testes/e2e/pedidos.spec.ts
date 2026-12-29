import { expect, test, webkit, type Page } from "@playwright/test";
import { abrirConta, conta, epub, foto, limpar, minhaConta, pdf, PNG } from "./apoio";

test.describe.configure({ mode: "serial" });
test.beforeEach(async () => { await limpar(); });
test.afterAll(async () => { await limpar(); });

const marcado = (page: Page, n: string) => page.evaluate((n) => [...(CSS.highlights.get(n) ?? [])].map(String), n);
const parado = (page: Page) => page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));

async function abrirLivro(page: Page, nome: string, buffer: Buffer) {
  await page.goto("/adicionar");
  await page.locator('input[type="file"]').setInputFiles({ name: nome, mimeType: "application/octet-stream", buffer });
  await page.getByLabel("Gênero").fill("Romance");
  if (nome.endsWith("epub")) await page.getByLabel("Páginas").fill("100");
  await page.getByRole("button", { name: "Salvar livro" }).click();
  await page.getByRole("link", { name: "Ler agora" }).click();
  await expect(page.locator(".leitor-folha canvas, .leitor-texto p").first()).toBeVisible();
  await parado(page);
}

/** Dois dedos que se afastam (ou se aproximam) em volta do centro da tela. */
async function pincar(page: Page, de: number, ate: number) {
  const cdp = await page.context().newCDPSession(page);
  const { width: l, height: a } = page.viewportSize()!;
  const pontos = (d: number) => [{ x: l / 2 - d / 2, y: a / 2, id: 0 }, { x: l / 2 + d / 2, y: a / 2, id: 1 }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: pontos(de).slice(0, 1) });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: pontos(de) });
  for (let i = 1; i <= 8; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: pontos(de + ((ate - de) * i) / 8) });
  const medida = await page.locator(".leitor-medida").textContent();
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  return medida;
}

/** Em cada quadro depois do toque: a letra e o ícone contrastam com o fundo do botão? */
const vigiar = (page: Page) => page.evaluate(() => {
  const luz = (cor: string) => {
    const [r, g, b] = cor.match(/[\d.]+/g)!.slice(0, 3).map((v) => { const c = Number(v) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const laranja = (cor: string) => cor === "rgb(255, 90, 31)";
  const ruins: string[] = [];
  const olhar = () => {
    document.querySelectorAll<HTMLElement>(".bt:not(:disabled)").forEach((b) => {
      const e = getComputedStyle(b);
      const fundo = e.backgroundColor === "rgba(0, 0, 0, 0)" ? "rgb(246, 245, 242)" : e.backgroundColor;
      const [x, y] = [luz(fundo), luz(e.color)].sort((m, n) => n - m);
      if ((x + 0.05) / (y + 0.05) < 2.9 || (laranja(fundo) && e.color !== "rgb(255, 255, 255)")) ruins.push(`${b.textContent || b.ariaLabel}: ${e.color} em ${fundo}`);
    });
    requestAnimationFrame(olhar);
  };
  olhar();
  (window as unknown as { ruins: string[] }).ruins = ruins;
});

test("cores no toque: branco no laranja e nunca branco no branco, também no iPhone", async ({ baseURL }) => {
  test.skip(test.info().project.name !== "celular", "é do celular");
  const navegador = await webkit.launch();
  const page = await navegador.newPage({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: "pt-BR" });
  await page.addInitScript(() => localStorage.setItem("abertura", "nao"));
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(conta("A").email);
  await page.getByLabel("Senha").fill(conta("A").senha);
  await page.getByRole("button", { name: "Entrar" }).tap();
  await expect(page.getByRole("heading", { name: "Na fila" })).toBeVisible();
  await vigiar(page);
  for (const nome of ["Estante", "Trechos", "Perfil", "Hoje"]) {
    await page.locator(".menu").getByRole("link", { name: nome }).tap();
    await expect(page.getByRole("heading", { level: 1, name: nome })).toBeAttached();
    await page.waitForTimeout(500);
  }
  expect(await page.evaluate(() => (window as unknown as { ruins: string[] }).ruins)).toEqual([]);
  await navegador.close();
});

test("logo em todas as seções, aba só com DEVORA e créditos", async ({ page }) => {
  await abrirConta(page, minhaConta());
  const laptop = test.info().project.name === "laptop";
  for (const rota of ["/", "/estante", "/adicionar", "/trechos", "/perfil", "/configuracoes", "/estante/todos"]) {
    await page.goto(rota);
    await expect(page.locator(laptop ? ".menu-logo .logo" : ".topo-app .logo")).toBeVisible();
    await expect(page).toHaveTitle("DEVORA");
  }
  await page.goto("/configuracoes");
  await expect(page.getByText("Created by Gabriel Tobar")).toBeVisible();
  await expect(page.getByText("Todos os direitos reservados")).toBeVisible();
  await page.getByText("Created by Gabriel Tobar").scrollIntoViewIfNeeded();
  await foto(page, "creditos");
});

test("completar os primeiros passos dá o selo, e ele fica", async ({ page }) => {
  await abrirConta(page, minhaConta());
  await expect(page.getByRole("heading", { name: "Primeiros passos" })).toBeVisible();
  const selo = page.locator(".conteudo").getByRole("img", { name: "Perfil verificado" });
  await page.goto("/perfil");
  await expect(page.getByText("Faltam 4 passos")).toBeVisible();
  await expect(selo).toHaveCount(0);
  await page.locator('input[type="file"]').setInputFiles({ name: "eu.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByText("Foto atualizada.")).toBeVisible();
  await page.goto("/adicionar");
  await page.locator('input[type="file"]').setInputFiles({ name: "iracema.pdf", mimeType: "application/pdf", buffer: pdf() });
  await page.getByLabel("Gênero").fill("Romance");
  await page.getByRole("button", { name: "Salvar livro" }).click();
  await expect(page).toHaveURL(/\/livro\//);
  await page.goto("/estante?nova=1");
  await page.getByLabel("Nome da pasta").fill("Praia");
  await page.getByRole("button", { name: "Criar" }).click();
  await expect(page).toHaveURL(/\/estante\/.+/);
  await page.goto("/configuracoes");
  await page.getByRole("button", { name: "Aumentar texto" }).click();
  await page.getByRole("button", { name: "Salvar ajustes" }).click();
  await expect(page.getByText("Ajustes salvos.")).toBeVisible();
  await expect(selo).toBeVisible();
  await page.goto("/perfil");
  await expect(selo).toBeVisible();
  await foto(page, "selo");
  await page.getByRole("button", { name: "Tirar foto" }).click();
  await expect(page.getByText("Foto removida.")).toBeVisible();
  await page.reload();
  await expect(selo).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Na fila" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Primeiros passos" })).toHaveCount(0);
});

test("próxima mordida mostra a capa oficial, segue o gênero e leva a capa para a estante", async ({ page }) => {
  await abrirConta(page, minhaConta());
  await abrirLivro(page, "iracema.pdf", pdf());
  await page.goto("/");
  const capa = page.locator(".mordida .capa img");
  await expect(capa).toHaveAttribute("src", /_next\/image.*openlibrary/);
  await expect.poll(() => capa.evaluate((i: HTMLImageElement) => i.naturalWidth), { timeout: 30_000 }).toBeGreaterThan(100);
  await expect(page.locator(".mordida")).toContainText("Porque você tem romance na estante");
  await foto(page, "mordida-capa", true);
  const titulo = (await page.locator(".mordida h3").textContent())!;
  await page.getByRole("button", { name: "Quero ler" }).click();
  await expect(page.locator(".mordida h3")).not.toHaveText(titulo, { timeout: 20_000 });
  await expect(page.locator(".mordida .etiquetas li").first()).toHaveText("Romance");
  await page.goto("/estante/quero-ler");
  await expect(page.getByRole("img", { name: new RegExp(`Capa de ${titulo}`) }).locator("img").first()).toHaveAttribute("src", /supabase\.co/);
});

test("sem a capa oficial, entra a capa pronta", async ({ page }) => {
  await page.route(/_next\/image/, (r) => r.abort());
  await abrirConta(page, minhaConta());
  await expect(page.locator(".mordida .capa-pronta")).toBeVisible();
});

test("PDF: grifa de várias cores e o grifo volta no lugar", async ({ page }) => {
  await abrirConta(page, minhaConta());
  await abrirLivro(page, "iracema.pdf", pdf(["Verdes mares bravios da minha", "terra natal, onde canta a", "jandaia. Outra frase vem aqui."]));
  await expect(page.locator(".leitor-camada span").first()).toBeAttached();
  const segurar = async (texto: string) => {
    const c = (await page.locator(".leitor-camada span", { hasText: texto }).first().boundingBox())!;
    await page.mouse.move(c.x + c.width * 0.7, c.y + c.height / 2);
    await page.mouse.down(); await page.waitForTimeout(600); await page.mouse.up();
    await expect(page.getByRole("dialog", { name: "Grifar" })).toBeVisible();
  };
  await segurar("Verdes");
  expect((await marcado(page, "selecao")).join("").replace(/\s+/g, " ")).toBe("Verdes mares bravios da minha terra natal, onde canta a jandaia.");
  await foto(page, "leitor-pdf-cores");
  await page.getByRole("button", { name: "Grifar de amarelo" }).click();
  await expect.poll(async () => (await marcado(page, "grifo-3")).length).toBe(1);
  await segurar("Outra");
  await page.getByRole("button", { name: "Grifar de azul" }).click();
  await expect.poll(async () => (await marcado(page, "grifo-5")).length).toBe(1);
  await page.waitForTimeout(1000);
  await page.reload();
  await expect.poll(async () => (await marcado(page, "grifo-3")).join("")).toContain("Verdes mares");
  await expect.poll(async () => (await marcado(page, "grifo-5")).join("")).toContain("Outra frase");
  await parado(page);
  await foto(page, "leitor-pdf-grifos");
});

test("página escaneada avisa que não dá para grifar", async ({ page }) => {
  await abrirConta(page, minhaConta());
  await abrirLivro(page, "iracema.pdf", pdf());
  const { width: l, height: a } = page.viewportSize()!;
  await page.mouse.move(l / 2, a / 2);
  await page.mouse.down(); await page.waitForTimeout(600); await page.mouse.up();
  await expect(page.getByText("Esta página é uma imagem")).toBeVisible();
});

test("pinça: aproxima o PDF e aumenta a letra do EPUB", async ({ page }) => {
  test.skip(test.info().project.name === "laptop", "só em tela de toque");
  await abrirConta(page, minhaConta());
  await abrirLivro(page, "iracema.pdf", pdf(["Verdes mares bravios da minha"]));
  const largura = async () => (await page.locator(".leitor-folha canvas").boundingBox())?.width ?? 0;
  const antes = await largura();
  const { width: l, height: a } = page.viewportSize()!;
  expect(await pincar(page, 80, 320)).toBe("400%");
  await expect.poll(largura).toBeCloseTo(antes * 4, -1);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  // O ponto entre os dedos continua entre os dedos.
  const c = (await page.locator(".leitor-folha canvas").boundingBox())!;
  expect(Math.abs(c.x + c.width / 2 - l / 2)).toBeLessThan(12);
  expect(Math.abs(c.y + c.height / 2 - a / 2)).toBeLessThan(60);
  await foto(page, "leitor-pinca");
  await pincar(page, 320, 60);
  await expect.poll(largura).toBeCloseTo(antes, 0);

  await abrirLivro(page, "dom.epub", epub({ capitulos: ["<p>Uma frase para ler com calma.</p>".repeat(60)] }));
  const letra = () => page.locator(".leitor-palco").evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  const de = await letra();
  await pincar(page, 100, 170);
  await expect.poll(letra).toBeGreaterThan(de + 8);
  await expect(page.locator(".leitor-medida")).toHaveCount(0);
  await foto(page, "leitor-letra-pinca");
});

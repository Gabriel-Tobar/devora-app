import { expect, test, type Page } from "@playwright/test";
import { abrirConta, epub, foto, limpar, minhaConta, pdf } from "./apoio";

test.describe.configure({ mode: "serial" });
test.beforeEach(async () => { await limpar(); });
test.afterAll(async () => { await limpar(); });

const texto = (c: number) => Array.from({ length: 22 }, (_, i) =>
  `<p>Parágrafo ${c}-${i} começa aqui. A vaga que se retira da praia, nos dias de <em>ressaca</em>, leva a frase ${c}x${i} para dentro. Depois vem o resto do texto, com calma.</p>`).join("");
const CAPITULOS = [`<h1>Capítulo um</h1>${texto(1)}`, `<h1>Capítulo dois</h1>${texto(2)}`, "<h1>Fim</h1><p>Última página.</p>"];

async function adicionar(page: Page, nome: string, buffer: Buffer, genero?: string) {
  await page.goto("/adicionar");
  await page.locator('input[type="file"]').setInputFiles({ name: nome, mimeType: "application/octet-stream", buffer });
  if (genero) await page.getByLabel("Gênero").fill(genero);
  else await page.getByLabel("Páginas").fill("256");
  await page.getByRole("button", { name: "Salvar livro" }).click();
  await expect(page).toHaveURL(/\/livro\//);
}
const pe = (page: Page) => page.locator(".leitor-pe span").last();
async function arrastar(page: Page, dx: number) {
  const { width, height } = page.viewportSize()!;
  await page.mouse.move(width / 2, height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 5; i++) await page.mouse.move(width / 2 + (dx * i) / 5, height / 2);
  await page.mouse.up();
}
/** Primeiras palavras visíveis na página. */
const primeiraFrase = (page: Page) => page.evaluate(() => {
  const palco = document.querySelector(".leitor-palco")!.getBoundingClientRect();
  const visivel = [...document.querySelectorAll(".leitor-texto p")].find((e) => [...e.getClientRects()].some((r) => r.left >= palco.left - 1 && r.left < palco.right));
  return visivel?.textContent?.slice(0, 16);
});
/** O parágrafo está, ao menos em parte, na página aberta. */
const aVista = (page: Page, inicio: string) => page.evaluate((inicio) => {
  const palco = document.querySelector(".leitor-palco")!.getBoundingClientRect();
  const p = [...document.querySelectorAll(".leitor-texto p")].find((e) => e.textContent!.startsWith(inicio));
  return [...(p?.getClientRects() ?? [])].some((r) => r.left >= palco.left - 1 && r.left < palco.right);
}, inicio);
const parado = (page: Page) => page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));

test("EPUB: abre, vira, esconde as barras, ajusta e continua do mesmo ponto", async ({ page, browser }) => {
  await abrirConta(page, minhaConta());
  await adicionar(page, "dom.epub", epub({ capitulos: CAPITULOS }));
  const livro = page.url();
  await page.getByRole("link", { name: "Ler agora" }).click();
  await expect(page.getByRole("heading", { name: "Capítulo um" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Principal" })).toBeHidden();
  await expect(pe(page)).toHaveText("1 de 256");
  await parado(page);
  await foto(page, "leitor");

  // Toque esconde, toque traz.
  const centro = { x: page.viewportSize()!.width / 2, y: page.viewportSize()!.height / 2 };
  await page.mouse.click(centro.x, centro.y);
  await expect(page.locator(".leitor-topo")).toHaveCSS("opacity", "0");
  await foto(page, "leitor-limpo");
  await page.mouse.click(centro.x, centro.y);
  await expect(page.locator(".leitor-topo")).toHaveCSS("opacity", "1");

  // Arrasto curto não vira; longo vira; para a direita volta.
  await arrastar(page, -40); await parado(page);
  await expect(pe(page)).toHaveText("1 de 256");
  await arrastar(page, -120); await parado(page);
  await expect(pe(page)).not.toHaveText("1 de 256");
  await arrastar(page, 120); await parado(page);
  await expect(pe(page)).toHaveText("1 de 256");
  for (let i = 0; i < 3; i++) { await page.keyboard.press("ArrowRight"); await parado(page); }
  const antes = (await primeiraFrase(page))!;
  const pagina = await pe(page).textContent();

  // Letra maior: o começo da página continua à vista.
  await page.getByRole("button", { name: "Ajustes" }).click();
  await page.getByRole("button", { name: "Aumentar texto" }).click();
  await page.getByRole("button", { name: "Aumentar texto" }).click();
  await page.getByRole("button", { name: "Fundo: Preto" }).click();
  await page.getByRole("button", { name: "Letra: Clara" }).click();
  await expect(page.locator(".leitor")).toHaveCSS("background-color", "rgb(20, 20, 20)");
  await parado(page);
  await foto(page, "leitor-ajustes");
  await page.keyboard.press("Escape");
  expect(await aVista(page, antes)).toBe(true);
  await expect(pe(page)).toHaveText(pagina!);
  await page.waitForTimeout(1500); // tempo de guardar lugar e ajustes

  // Outro aparelho, de outro tamanho: mesmo ponto, mesmos ajustes.
  const outro = await browser.newPage({ viewport: { width: 700, height: 500 } });
  await abrirConta(outro, minhaConta());
  await expect(outro.getByText("Devorando agora")).toBeVisible();
  await outro.getByRole("link", { name: "Continuar lendo" }).click();
  await expect(pe(outro)).toHaveText(pagina!);
  expect(await aVista(outro, antes)).toBe(true);
  await expect(outro.locator(".leitor-palco")).toHaveCSS("font-size", "22px");
  await outro.close();

  // Anda até o fim: chega a 100%, mas só a pessoa marca como devorado.
  for (let i = 0; i < 120 && (await pe(page).textContent()) !== "256 de 256"; i++) { await page.keyboard.press("ArrowRight"); await parado(page); }
  await expect(pe(page)).toHaveText("256 de 256");
  await expect(page.getByText("Última página.")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await page.getByRole("button", { name: "Voltar para o livro" }).click();
  await expect(page).toHaveURL(livro);
  await expect(page.getByText("100% lido")).toBeVisible();
  await expect(page.getByRole("button", { name: "Já terminei" })).toBeVisible();
});

test("grifo e anotação ficam no lugar", async ({ page }) => {
  await abrirConta(page, minhaConta());
  await adicionar(page, "dom.epub", epub({ capitulos: CAPITULOS }));
  await page.getByRole("link", { name: "Ler agora" }).click();
  const alvo = page.getByText("Parágrafo 1-1 começa");
  await expect(alvo).toBeVisible();
  await parado(page);
  const segurar = async () => {
    const c = (await alvo.boundingBox())!;
    await page.mouse.move(c.x + 30, c.y + 12);
    await page.mouse.down(); await page.waitForTimeout(600); await page.mouse.up();
  };
  const marcado = (n: string) => page.evaluate((n) => [...(CSS.highlights.get(n) ?? [])].map(String), n);
  await segurar();
  await expect(page.getByRole("dialog", { name: "Grifar" })).toBeVisible();
  expect(await marcado("selecao")).toEqual(["Parágrafo 1-1 começa aqui."]);
  await page.getByRole("button", { name: "Fim: uma palavra para frente" }).click();
  await expect.poll(() => marcado("selecao")).toEqual(["Parágrafo 1-1 começa aqui. A"]);
  await page.getByRole("button", { name: "Fim: uma palavra para trás" }).click();
  await foto(page, "leitor-grifar");
  await page.getByRole("button", { name: "Grifar de laranja" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect.poll(() => marcado("grifo-0")).toEqual(["Parágrafo 1-1 começa aqui."]);

  await page.getByRole("button", { name: "Ajustes" }).click();
  await page.getByRole("button", { name: "Aumentar texto" }).click();
  await page.keyboard.press("Escape");
  await page.waitForTimeout(1200);
  await page.reload();
  await expect.poll(() => marcado("grifo-0")).toEqual(["Parágrafo 1-1 começa aqui."]);
  await parado(page);
  await foto(page, "leitor-grifo");

  await segurar();
  await page.getByRole("button", { name: "Anotar", exact: true }).last().click();
  await page.getByRole("textbox").fill("Bonito isso.");
  await page.getByRole("button", { name: "Salvar anotação" }).click();
  await expect(page.getByText("Anotação salva.")).toBeVisible();
  await page.goto("/trechos");
  await expect(page.getByText("Bonito isso.")).toBeVisible();
  await expect(page.getByText("Parágrafo 1-1 começa aqui.")).toBeVisible();

  await page.goBack();
  await expect(alvo).toBeVisible();
  await parado(page);
  await segurar();
  await page.getByRole("button", { name: "Tirar grifo" }).click();
  await expect.poll(() => marcado("grifo-0")).toEqual([]);
});

test("EPUB malicioso não roda script nem busca nada de fora", async ({ page }) => {
  const fora: string[] = [];
  page.on("request", (r) => { if (r.url().includes("exemplo.invalid")) fora.push(r.url()); });
  await abrirConta(page, minhaConta());
  await adicionar(page, "mau.epub", epub({ capitulos: [`<h1 onclick="window.mau=1">Título</h1><script>window.mau=1</script>
    <img src="https://exemplo.invalid/a.png" onerror="window.mau=1" alt=""/><img src="img/nao-existe.png" onerror="window.mau=1" alt=""/>
    <iframe src="https://exemplo.invalid/b"></iframe><svg xmlns="http://www.w3.org/2000/svg" onload="window.mau=1"><image href="//exemplo.invalid/c.png"/></svg>
    <p style="background:url(https://exemplo.invalid/d)">Texto <a href="javascript:window.mau=1">do link</a> limpo.</p><img src="img/capa%20um.png" alt="desenho"/>`] }));
  await page.getByRole("link", { name: "Ler agora" }).click();
  await expect(page.getByText("Texto do link limpo.")).toBeVisible();
  await expect(page.locator(".leitor-texto img")).toHaveCount(1);
  expect(await page.locator(".leitor-texto").evaluate((e) => e.querySelectorAll("script, iframe, a, svg, [style], [onclick]").length)).toBe(0);
  expect(await page.evaluate(() => "mau" in window)).toBe(false);
  expect(fora).toEqual([]);
});

test("PDF: vira, dá zoom e guarda a página", async ({ page }) => {
  await abrirConta(page, minhaConta());
  await adicionar(page, "iracema.pdf", pdf(), "Romance");
  await page.getByRole("link", { name: "Ler agora" }).click();
  await expect(page.locator(".leitor-folha canvas")).toBeVisible();
  await expect(pe(page)).toHaveText("1 de 2");
  await arrastar(page, -120); await parado(page);
  await expect(pe(page)).toHaveText("2 de 2");
  await page.getByRole("button", { name: "Ajustes" }).click();
  await expect(page.getByRole("button", { name: "Aumentar texto" })).toHaveCount(0);
  const largura = async () => (await page.locator(".leitor-folha canvas").boundingBox())?.width ?? 0; // some por um instante na troca da folha
  const l = await largura();
  expect(l).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Aumentar zoom" }).click();
  await expect.poll(largura).toBeCloseTo(l * 1.5, 0);
  await foto(page, "leitor-pdf");
  await page.waitForTimeout(1500);
  await page.reload();
  await expect(pe(page)).toHaveText("2 de 2");
});

test("dedo de verdade: arrasta, segura, toca e gira a tela", async ({ page }) => {
  test.skip(test.info().project.name === "laptop", "só em tela de toque");
  await abrirConta(page, minhaConta());
  await adicionar(page, "dom.epub", epub({ capitulos: CAPITULOS }));
  await page.getByRole("link", { name: "Ler agora" }).click();
  await expect(page.getByRole("heading", { name: "Capítulo um" })).toBeVisible();
  await parado(page);
  const cdp = await page.context().newCDPSession(page);
  const dedo = (type: "touchStart" | "touchMove" | "touchEnd", x = 0, y = 0) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const { width: l, height: a } = page.viewportSize()!;

  await dedo("touchStart", l * 0.7, a / 2);
  for (let i = 1; i <= 6; i++) await dedo("touchMove", l * 0.7 - i * 25, a / 2);
  await dedo("touchEnd"); await parado(page);
  await expect(pe(page)).not.toHaveText("1 de 256");
  const antes = (await primeiraFrase(page))!;

  await page.touchscreen.tap(l / 2, a / 2);
  await expect(page.locator(".leitor-topo")).toHaveCSS("opacity", "0");
  await page.setViewportSize({ width: a, height: l });
  await expect(page.locator(".leitor-texto")).toHaveCSS("column-count", "2");
  await expect.poll(() => aVista(page, antes)).toBe(true);
  await foto(page, "leitor-deitado");
  await page.setViewportSize({ width: l, height: a });
  await expect(page.locator(".leitor-texto")).toHaveCSS("column-count", "1");
  await expect.poll(() => aVista(page, antes)).toBe(true);

  await dedo("touchStart", l / 2 - 60, 180); await page.waitForTimeout(600); await dedo("touchEnd");
  await expect(page.getByRole("dialog", { name: "Grifar" })).toBeVisible();
});

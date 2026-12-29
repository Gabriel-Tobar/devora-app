import { expect, test } from "@playwright/test";

// Com placa de vídeo: sem ela o navegador de teste desenha pelo processador e a animação se arrasta.
test.use({ storageState: { cookies: [], origins: [] }, launchOptions: { args: ["--enable-gpu", "--use-angle=default", "--ignore-gpu-blocklist"] } });
const estado = "html[data-abertura]";

test("abertura toca uma vez por sessão e dá lugar ao login", async ({ page }) => {
  const erros: string[] = [];
  page.on("console", (m) => { if (m.type() === "error" || m.text().includes("massa:")) erros.push(m.text()); });
  page.on("pageerror", (e) => erros.push(e.message));
  await page.goto("/login", { waitUntil: "commit" });
  await expect(page.locator(".abertura canvas")).toBeVisible();
  await expect(page.locator(estado)).toHaveCount(0);
  await expect(page.locator(".abertura")).toBeHidden();
  await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
  await page.reload();
  await expect(page.locator(".abertura")).toBeHidden();
  expect(erros).toEqual([]);
});

test("um toque pula a abertura", async ({ page }) => {
  await page.goto("/login", { waitUntil: "commit" });
  await expect(page.locator(".abertura canvas")).toBeVisible();
  await page.mouse.click(50, 50);
  await expect(page.locator(estado)).toHaveCount(0, { timeout: 1500 });
});

test("movimento reduzido: sem abertura e com a logo parada no carregamento", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/componentes?tela=carregamento");
  await expect(page.locator(".abertura")).toBeHidden();
  await expect(page.locator(".carregamento .logo")).toBeVisible();
  await expect(page.locator(".carregamento canvas")).toBeHidden();
});

test("carregamento anima com a massa", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("abertura", "nao"));
  await page.goto("/componentes?tela=carregamento");
  const massa = page.locator(".carregamento canvas");
  await expect(massa).toBeVisible();
  await page.waitForTimeout(700);
  await page.screenshot({ path: `capturas/${test.info().project.name}-carregamento-massa.png` });
});

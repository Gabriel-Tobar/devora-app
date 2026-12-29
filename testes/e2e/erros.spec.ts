import { expect, test } from "@playwright/test";
import { abrirConta, foto, minhaConta } from "./apoio";

const semSobra = (page: import("@playwright/test").Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test("páginas que não existem têm tela própria e caminho de volta", async ({ page }) => {
  await abrirConta(page, minhaConta());
  await page.goto("/nao-existe");
  await expect(page.getByRole("heading", { name: "Alguém devorou esta página" })).toBeVisible();
  expect(await semSobra(page)).toBe(true);
  await foto(page, "erro-404");

  for (const rota of ["/livro/00000000-0000-4000-8000-000000000000", "/estante/nao-existe"]) {
    await page.goto(rota);
    await expect(page.getByRole("heading", { name: "Isso não está na sua estante" })).toBeVisible();
    await expect(page.getByRole("navigation")).toBeVisible();
  }
  expect(await semSobra(page)).toBe(true);
  await page.waitForTimeout(1400);
  await foto(page, "erro-estante");
  await page.getByRole("link", { name: "Ver a estante" }).click();
  await expect(page).toHaveURL("/estante");
});

test("sem internet avisa no topo e some quando volta", async ({ page, context }) => {
  await abrirConta(page, minhaConta());
  const aviso = page.getByText("Sem internet.");
  await context.setOffline(true);
  await expect(aviso).toBeVisible();
  await foto(page, "sem-internet");
  await context.setOffline(false);
  await expect(aviso).toBeHidden();
});

test("falha mostra a tela de erro e deixa tentar de novo", async ({ page }) => {
  test.skip(!/:3000/.test(process.env.E2E_URL ?? ""), "a falha de propósito só existe em desenvolvimento");
  await page.goto("/componentes?tela=falha");
  await expect(page.getByRole("heading", { name: "Engasgamos aqui" })).toBeVisible();
  expect(await semSobra(page)).toBe(true);
  await page.addStyleTag({ content: "nextjs-portal { display: none }" });
  await page.waitForTimeout(1500);
  await foto(page, "erro-falha");
  await page.getByRole("button", { name: "Tentar de novo" }).click();
  await expect(page.getByRole("heading", { name: "Engasgamos aqui" })).toBeVisible();
});

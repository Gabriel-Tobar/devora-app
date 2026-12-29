import { expect, test, type Page } from "@playwright/test";

export type Letra = "A" | "B" | "C";
export const conta = (l: Letra) => ({ email: process.env[`E2E_EMAIL_${l}`]!, senha: process.env[`E2E_SENHA_${l}`]! });
/** Uma conta por tamanho de tela, porque os três rodam ao mesmo tempo. */
export const minhaConta = (): Letra => ({ celular: "A", tablet: "B", laptop: "C" } as const)[test.info().project.name as "celular"];
export const foto = (page: Page, nome: string, inteira = false) =>
  page.screenshot({ path: `capturas/${test.info().project.name}-${nome}.png`, animations: "disabled", fullPage: inteira });

export async function entrar(page: Page, l: Letra) {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(conta(l).email);
  await page.getByLabel("Senha").fill(conta(l).senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { name: "Na fila" })).toBeVisible();
}

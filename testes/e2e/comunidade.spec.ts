import { expect, test } from "@playwright/test";
import { abrirConta, epub, foto, limpar, minhaConta, PNG, type Letra } from "./apoio";

test.describe.configure({ mode: "serial" });
test.beforeEach(async () => { await limpar(); });
test.afterAll(async () => { await limpar(); });

const vizinha = (): Letra => ({ A: "B", B: "C", C: "A" } as const)[minhaConta() as "A"];

test("perfil com bio, publicar com livro, curtir, responder e apagar", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const marca = `${test.info().project.name} ${Date.now()}`, bio = `Leio de tudo. ${marca}`;
  await abrirConta(page, minhaConta());
  await page.goto("/perfil");
  await page.locator('input[type="file"]').setInputFiles({ name: "eu.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByText("Foto atualizada.")).toBeVisible();
  await page.getByLabel("Bio").fill(bio);
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(page.getByText("Salvo.")).toBeVisible();
  await expect(page.getByLabel("Bio")).toHaveValue(bio);

  await page.goto("/adicionar");
  await page.locator('input[type="file"]').setInputFiles({ name: "x.epub", mimeType: "application/epub+zip", buffer: epub() });
  await page.getByRole("button", { name: "Salvar livro" }).click();
  await page.getByRole("link", { name: "Falar sobre este livro" }).click();
  await expect(page.getByRole("combobox")).toContainText("Dom Casmurro");
  const caixa = page.getByRole("textbox", { name: "Nova publicação" }), publicar = page.getByRole("button", { name: "Publicar" });
  await expect(publicar).toBeDisabled();
  await caixa.fill(`Capitu traiu ou não? ${marca}\nQuero ouvir vocês.`);
  await publicar.click();
  await expect(page.getByText("Publicado.")).toBeVisible();
  await expect(caixa).toHaveValue("");
  const post = page.locator(".post", { hasText: marca });
  await expect(post.getByRole("img", { name: /Capa de Dom Casmurro/ }).locator("img")).toBeVisible();
  await expect(post).toContainText("agora");

  // Outra pessoa vê a publicação, a foto, a capa e a bio.
  const contexto = await browser.newContext({ ...test.info().project.use, storageState: test.info().project.use.storageState });
  const outra = await contexto.newPage();
  await abrirConta(outra, vizinha());
  await outra.goto("/comunidade");
  const visto = outra.locator(".post", { hasText: marca });
  await expect(visto).toBeVisible();
  for (const img of await visto.locator("img").all()) await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  await expect(visto.getByRole("button", { name: "Apagar publicação" })).toHaveCount(0);
  await visto.getByRole("button", { name: /Curtir/ }).click();
  await expect(visto.getByRole("button", { name: "Curtir, 1 curtida", exact: true })).toHaveAttribute("aria-pressed", "true");
  await visto.getByRole("link", { name: /Responder/ }).click();
  await outra.getByRole("textbox", { name: "Sua resposta" }).fill(`Para mim, não. ${marca}`);
  await outra.getByRole("button", { name: "Responder", exact: true }).click();
  await expect(outra.getByRole("heading", { name: "1 resposta" })).toBeVisible();
  await foto(outra, "comunidade-conversa", true);
  await outra.goto("/comunidade/perfis");
  await outra.getByLabel("Buscar por nome ou bio").fill(marca);
  await expect(outra.locator(".perfis li")).toHaveCount(1);
  await outra.locator(".perfis a").click();
  await expect(outra.locator(".sobre")).toContainText(bio);
  await expect(outra.locator(".sobre")).toContainText("1 publicação");
  await expect(outra.getByRole("link", { name: "Editar perfil" })).toHaveCount(0);
  expect(await outra.content()).not.toContain(process.env[`E2E_EMAIL_${minhaConta()}`]!);
  await foto(outra, "comunidade-perfil", true);
  await contexto.close();

  await page.reload();
  await expect(post.getByRole("button", { name: "Curtir, 1 curtida", exact: true })).toHaveAttribute("aria-pressed", "false");
  await expect(post.getByRole("link", { name: "Responder, 1 resposta" })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await foto(page, "comunidade");
  await post.getByRole("button", { name: "Apagar publicação" }).click();
  await page.getByRole("button", { name: "Cancelar" }).click();
  await post.getByRole("button", { name: "Apagar publicação" }).click();
  await page.getByRole("button", { name: "Apagar", exact: true }).click();
  await expect(post).toHaveCount(0);
});

test("grifo do livro vai para a comunidade", async ({ page }) => {
  await abrirConta(page, minhaConta());
  await page.goto("/adicionar");
  await page.locator('input[type="file"]').setInputFiles({ name: "x.epub", mimeType: "application/epub+zip", buffer: epub({ capitulos: ["<p>Olhos de cigana oblíqua e dissimulada.</p>"] }) });
  await page.getByRole("button", { name: "Salvar livro" }).click();
  await page.getByRole("link", { name: "Ler agora" }).click();
  const c = (await page.locator(".leitor-texto p").first().boundingBox())!;
  await page.mouse.move(c.x + 20, c.y + 14); await page.mouse.down(); await page.waitForTimeout(600); await page.mouse.up();
  await page.getByRole("button", { name: "Grifar de amarelo" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.waitForTimeout(800);
  await page.goto(page.url().replace(/\/ler$/, ""));
  await foto(page, "livro-grifos", true);
  await page.getByRole("link", { name: /Compartilhar grifo/ }).click();
  await expect(page.locator(".compor .citacao")).toContainText("Olhos de cigana");
  await foto(page, "comunidade-grifo");
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page).toHaveURL("/comunidade");
  const post = page.locator(".post").filter({ has: page.getByRole("button", { name: "Apagar publicação" }) });
  await expect(post).toHaveCount(1);
  await expect(post.locator(".citacao")).toContainText("Olhos de cigana oblíqua");
  await expect(post.locator(".post-livro")).toContainText("Dom Casmurro");
});

test("endereço antigo e publicação que não existe", async ({ page }) => {
  await abrirConta(page, minhaConta());
  await page.goto("/trechos");
  await expect(page).toHaveURL("/comunidade");
  await expect(page.getByText("Além de devorar, nós compartilhamos.")).toBeVisible();
  for (const r of ["/comunidade/x", "/comunidade/00000000-0000-4000-8000-000000000000", "/comunidade/perfil/00000000-0000-4000-8000-000000000000"]) {
    await page.goto(r);
    await expect(page.locator(".tela-erro")).toBeVisible();
  }
});

test("criar conta: abre pelo login e confere os campos", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("link", { name: "Criar conta" }).click();
  await expect(page).toHaveURL("/criar-conta");
  await page.getByLabel("Nome").fill("Ana");
  await page.getByLabel("E-mail").fill("ana@exemplo.com");
  await page.getByLabel("Senha", { exact: true }).fill("12345678");
  await page.getByLabel("Confirmar senha").fill("12345679");
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.getByText("As duas senhas não são iguais.")).toBeVisible();
  await expect(page.getByLabel("E-mail")).toHaveValue("ana@exemplo.com");
  await expect(page.getByLabel("Nome")).toHaveValue("Ana");
  await foto(page, "criar-conta", true);
});

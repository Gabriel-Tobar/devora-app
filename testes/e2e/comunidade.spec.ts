import { expect, test, type Locator, type Page } from "@playwright/test";
import { abrirConta, epub, foto, limpar, minhaConta, PNG, quemE, type Letra } from "./apoio";

test.describe.configure({ mode: "serial" });
test.beforeEach(async () => { await limpar(); });
test.afterAll(async () => { await limpar(); });

const opcao = async (page: Page, post: Locator, nome: string) => {
  await post.hover();
  await post.getByRole("button", { name: "Opções da publicação" }).click();
  await page.getByRole("menuitem", { name: nome }).click();
};
const vizinha = (): Letra => ({ A: "B", B: "C", C: "A" } as const)[minhaConta() as "A"];

test("perfil com bio, publicar com livro, curtir, comentar, buscar e excluir", async ({ page, browser }) => {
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
  await expect(page.getByText("Escrever bio")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Ver todos/ })).toHaveCount(0);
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
  await expect(visto.getByRole("button", { name: "Opções da publicação" })).toHaveCount(0);
  await expect(visto.getByRole("button", { name: /^Elo .+ de/ })).toBeVisible();
  await visto.getByRole("button", { name: /Curtir/ }).click();
  await expect(visto.getByRole("button", { name: "Curtir, 1 curtida", exact: true })).toHaveAttribute("aria-pressed", "true");
  await visto.getByRole("link", { name: /Comentar/ }).click();
  await outra.getByRole("textbox", { name: "Seu comentário" }).fill(`Para mim, não. ${marca}`);
  await outra.getByRole("button", { name: "Comentar", exact: true }).click();
  await expect(outra.getByRole("heading", { name: "1 comentário" })).toBeVisible();
  await foto(outra, "comunidade-conversa", true);
  await outra.goto("/comunidade");
  const busca = outra.getByLabel("Buscar pessoas e publicações");
  await busca.fill(marca.toUpperCase());
  await expect(outra.locator(".achados li")).toHaveCount(1);
  await expect(outra.locator(".comunidade-feed .post")).toHaveCount(1);
  await foto(outra, "comunidade-busca");
  await busca.fill("nada-assim-existe");
  await expect(outra.getByText("Nada com")).toBeVisible();
  await busca.fill(marca);
  await outra.locator(".achados a").click();
  await expect(outra.locator(".sobre")).toContainText(bio);
  await expect(outra.locator(".sobre-numeros > div", { hasText: "publicação" }).locator("dd")).toHaveText("1");
  await expect(outra.getByRole("link", { name: "Editar perfil" })).toHaveCount(0);
  expect(await outra.content()).not.toContain(process.env[`E2E_EMAIL_${minhaConta()}`]!);
  await foto(outra, "comunidade-perfil", true);
  await contexto.close();

  await page.reload();
  await expect(post.getByRole("button", { name: "Curtir, 1 curtida", exact: true })).toHaveAttribute("aria-pressed", "false");
  await expect(post.getByRole("link", { name: "Comentar, 1 comentário" })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await foto(page, "comunidade");

  // Os números da publicação, só para quem publicou.
  await opcao(page, post, "Ver desempenho");
  const janela = page.getByRole("dialog", { name: "Desempenho" }), numero = (n: string) => janela.locator(".desempenho > div", { hasText: n }).locator("dd");
  await expect(numero("Visualizações")).toHaveText(/^[12]\D/); // a terceira conta roda ao mesmo tempo e também pode ver
  await expect(numero("Curtidas")).toHaveText(/^1\D/);
  await expect(numero("Comentários")).toHaveText(/^1\D/);
  await expect(numero("Aberturas")).toHaveText(/^[1-9]/);
  await page.waitForTimeout(350);
  await foto(page, "desempenho");
  await page.keyboard.press("Escape");
  await opcao(page, post, "Excluir");
  await page.getByRole("button", { name: "Cancelar" }).click();
  await opcao(page, post, "Excluir");
  await page.getByRole("button", { name: "Excluir", exact: true }).click();
  await expect(post).toHaveCount(0);
});

test("imagem, link, @, editar e deixar privado", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const marca = `${test.info().project.name} ${Date.now()}`;
  await abrirConta(page, minhaConta());
  await page.goto("/comunidade");
  const caixa = page.getByRole("textbox", { name: "Nova publicação" });
  await caixa.fill("Oi, ");
  await page.getByRole("button", { name: "Marcar alguém" }).click();
  const pessoas = page.getByRole("listbox", { name: "Pessoas para marcar" });
  await expect(pessoas.getByRole("option").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(pessoas).toHaveCount(0);
  await caixa.fill("Oi, ");
  await caixa.pressSequentially("@teste");
  await foto(page, "comunidade-arroba");
  const { arroba, nome } = await quemE(vizinha());
  await pessoas.getByRole("option", { name: nome }).click();
  await expect(caixa).toHaveValue(`Oi, @${arroba} `);
  await caixa.pressSequentially(marca);
  await page.locator('.compor input[type="file"]').setInputFiles({ name: "foto.png", mimeType: "image/png", buffer: PNG });
  await expect(page.locator(".compor-imagem img")).toBeVisible();
  await page.getByRole("button", { name: "Colocar link" }).click();
  await page.getByLabel("Link", { exact: true }).fill("isso não é link");
  await page.getByRole("combobox").click();
  await page.getByRole("option", { name: "Outro livro ou assunto" }).click();
  await page.getByLabel("Qual?").fill("Poesia de cordel");
  const publicar = page.getByRole("button", { name: "Publicar" });
  await publicar.click();
  await expect(page.getByText("Confira o link.")).toBeVisible();
  await page.getByLabel("Link", { exact: true }).fill("devora.app/cordel");
  await foto(page, "comunidade-compor");
  await publicar.click();
  await expect(page.getByText("Publicado.")).toBeVisible();
  const post = page.locator(".post", { hasText: marca });
  await expect(post.locator(".post-imagem img")).toBeVisible();
  await expect(post.locator(".post-link")).toHaveAttribute("href", "https://devora.app/cordel");
  await expect(post.locator(".post-link")).toHaveAttribute("rel", /noopener/);
  await expect(post.locator(".post-assunto")).toContainText("Poesia de cordel");
  await foto(page, "comunidade-post");

  // Quem foi marcado vê em Hoje, com a imagem na publicação.
  const contexto = await browser.newContext({ ...test.info().project.use, storageState: test.info().project.use.storageState });
  const outra = await contexto.newPage();
  await abrirConta(outra, vizinha());
  await expect(outra.locator(".conversa", { hasText: marca })).toContainText("Marcou você");
  await foto(outra, "hoje-comunidade", true);
  await outra.goto("/comunidade");
  const visto = outra.locator(".post", { hasText: marca });
  await expect.poll(() => visto.locator(".post-imagem img").evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  await expect(visto.getByRole("link", { name: `@${arroba}` })).toHaveAttribute("href", /\/comunidade\/perfil\//);

  await opcao(page, post, "Deixar só para mim");
  await expect(post).toContainText("Só você vê");
  await outra.reload();
  await expect(outra.getByRole("textbox", { name: "Nova publicação" })).toBeVisible();
  await expect(visto).toHaveCount(0);
  await opcao(page, post, "Deixar todo mundo ver");
  await expect(post).not.toContainText("Só você vê");

  await opcao(page, post, "Editar");
  const form = page.getByRole("form", { name: "Editar publicação" });
  await form.getByRole("textbox", { name: "Editar texto" }).fill(`Mudei de ideia. ${marca}`);
  await form.getByRole("button", { name: "Tirar a imagem" }).click();
  await form.getByRole("button", { name: "Tirar o link" }).click();
  await foto(page, "comunidade-editar");
  await form.getByRole("button", { name: "Salvar" }).click();
  await expect(post).toContainText("Mudei de ideia.");
  await expect(post).toContainText("editado");
  await expect(post.locator(".post-imagem, .post-link")).toHaveCount(0);
  await expect(post.locator(".post-assunto")).toContainText("Poesia de cordel");
  await outra.reload();
  await expect(visto).toContainText("Mudei de ideia.");
  await contexto.close();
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
  const post = page.locator(".post").filter({ has: page.getByRole("button", { name: "Opções da publicação" }) });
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
  await expect(page.getByLabel("Confirmar senha")).toHaveCount(0);
  const senha = page.getByLabel("Senha", { exact: true });
  await senha.fill("12345678");
  await expect(senha).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Mostrar a senha" }).click();
  await expect(senha).toHaveAttribute("type", "text");
  // O navegador aceita este e-mail, o app não: o cadastro nem chega a ser tentado.
  await page.getByLabel("E-mail").fill("ana@exemplo");
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.getByText("Confira o e-mail.")).toBeVisible();
  await expect(page.getByLabel("E-mail")).toHaveValue("ana@exemplo");
  await expect(page.getByLabel("Nome")).toHaveValue("Ana");
  await foto(page, "criar-conta", true);
  await page.getByRole("link", { name: "Ler termos do site" }).click();
  await expect(page).toHaveURL("/termos");
  await expect(page.getByRole("heading", { name: "Termos, privacidade e dados" })).toBeVisible();
  await foto(page, "termos");
});

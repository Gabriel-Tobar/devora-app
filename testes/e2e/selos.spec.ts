import { expect, test, type Page } from "@playwright/test";
import { abrirConta, epub, foto, limpar, minhaConta, pdf } from "./apoio";

test.describe.configure({ mode: "serial" });
test.beforeEach(async () => { await limpar(); });
test.afterAll(async () => { await limpar(); });

const parado = (page: Page) => page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running" || a.effect?.getTiming().iterations === Infinity));

async function adicionar(page: Page, nome: string, buffer: Buffer) {
  await page.goto("/adicionar");
  await page.locator('input[type="file"]').setInputFiles({ name: nome, mimeType: "application/octet-stream", buffer });
  await page.getByLabel("Gênero").fill("Romance");
  if (nome.endsWith("epub")) await page.getByLabel("Páginas").fill("100");
  await page.getByRole("button", { name: "Salvar livro" }).click();
  await expect(page).toHaveURL(/\/livro\//);
}

test("favoritar na página e na estante, e o favorito aparece no perfil público", async ({ page }) => {
  await abrirConta(page, minhaConta());
  await adicionar(page, "dom.epub", epub());
  const coracao = page.getByRole("button", { name: "Favorito", exact: true });
  await expect(coracao).toHaveAttribute("aria-pressed", "false");
  await coracao.click();
  await expect(coracao).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("está nos seus favoritos")).toBeVisible();
  await foto(page, "livro-favorito");

  await page.goto("/perfil");
  const favoritos = page.getByRole("list", { name: "Livros favoritos" });
  await expect(favoritos.getByRole("link", { name: "Abrir Dom Casmurro" })).toBeVisible();
  await foto(page, "perfil-selos", true);
  await page.getByRole("link", { name: "Ver meu perfil" }).click();
  await expect(page).toHaveURL(/\/comunidade\/perfil\//);
  await expect(favoritos).toContainText("Dom Casmurro");
  await expect(favoritos.locator("img")).toHaveJSProperty("complete", true);
  await expect(page.locator(".sobre-numeros > div").first()).toHaveText("livros devorados0");
  await foto(page, "perfil-publico", true);

  await page.goto("/estante/todos");
  const livro = page.locator(".grade-livros li").first();
  await expect(livro.getByRole("img", { name: "Favorito" })).toBeVisible();
  await livro.hover();
  await livro.getByRole("button", { name: "Opções de Dom Casmurro" }).click();
  await page.getByRole("menuitem", { name: "Tirar dos favoritos" }).click();
  await expect(page.getByText("Dom Casmurro saiu dos favoritos.")).toBeVisible();
  await expect(livro.getByRole("img", { name: "Favorito" })).toHaveCount(0);
});

test("o primeiro livro dá um selo: aviso, janela, perfil e devolução na hora", async ({ page }) => {
  await abrirConta(page, minhaConta());
  await adicionar(page, "iracema.pdf", pdf());
  const livro = page.url();
  await page.getByRole("button", { name: "Já terminei" }).click();
  // Primeiro o XP; o selo vem depois que ele sai.
  await page.locator(".ganho:not(.ganho-selo)").getByRole("button", { name: "Fechar aviso" }).click();
  const aviso = page.locator(".ganho-selo");
  await expect(aviso).toContainText("Primeira Mordida");
  await page.waitForTimeout(900);
  await foto(page, "selo-aviso");
  await aviso.getByRole("button", { name: /Selo novo: Primeira Mordida/ }).click();
  const janela = page.getByRole("dialog", { name: "Primeira Mordida" });
  await expect(janela).toContainText("Devore um livro até o fim.");
  await parado(page);
  await foto(page, "selo-janela");
  await janela.getByRole("link", { name: "Ver meus selos" }).click();
  await expect(page).toHaveURL(/\/perfil#selos/);
  await expect(janela).toHaveCount(0);

  const selos = page.locator("#selos");
  await expect(selos.getByRole("button", { name: "Selo Primeira Mordida", exact: true })).toBeVisible();
  await expect(selos.getByRole("button", { name: "Selo Boca Cheia, ainda não ganhou" })).toContainText("1 de 5");
  await expect(selos.getByRole("heading", { name: "Eventos" })).toBeVisible();
  await expect(selos).not.toContainText("Esfomeado");
  await foto(page, "selos-meus", true);
  await selos.getByRole("button", { name: "Selo Boca Cheia, ainda não ganhou" }).click();
  await expect(page.getByRole("dialog", { name: "Boca Cheia" })).toContainText("1 de 5");
  await foto(page, "selo-falta");
  await page.keyboard.press("Escape");
  await expect(page.getByText("1 livro devorado")).toBeVisible();

  // Recarregar não repete o aviso.
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Na fila" })).toBeVisible();
  await page.waitForTimeout(700);
  await expect(aviso).toHaveCount(0);

  // Foi sem querer: volta para a fila, e o selo sai junto com os pontos.
  await page.goto(`${livro}/editar`);
  await page.getByRole("combobox", { name: "Status" }).click();
  await page.getByRole("option", { name: "Na fila" }).click();
  await page.getByRole("button", { name: "Salvar", exact: false }).first().click();
  await expect(page).toHaveURL(livro);
  await page.goto("/perfil");
  await expect(selos.getByRole("button", { name: "Selo Primeira Mordida, ainda não ganhou" })).toBeVisible();
});

test("modo Noite: liga pela lua, vale para EPUB e PDF, fica guardado e uma cor desliga", async ({ page }) => {
  await abrirConta(page, minhaConta());
  await adicionar(page, "dom.epub", epub({ capitulos: ["<h1>Capítulo um</h1>" + "<p>Uma noite destas, vindo da cidade para o Engenho Novo, encontrei no trem da Central um rapaz aqui do bairro.</p>".repeat(20)] }));
  await page.getByRole("link", { name: "Ler agora" }).click();
  const leitor = page.locator(".leitor:visible"), lua = page.locator(".leitor-topo").getByRole("button", { name: "Noite" });
  await expect(page.getByRole("heading", { name: "Capítulo um" })).toBeVisible();
  await expect(leitor).toHaveCSS("background-color", "rgb(246, 245, 242)");
  await lua.click();
  await expect(leitor).toHaveCSS("background-color", "rgb(23, 17, 11)");
  await expect(leitor).toHaveCSS("color", "rgb(226, 196, 154)");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#17110B");
  await foto(page, "noite-epub");
  await page.getByRole("button", { name: "Ajustes" }).click();
  const chave = page.getByRole("switch", { name: /Noite/ });
  await expect(chave).toBeChecked();
  await parado(page);
  await foto(page, "noite-ajustes");
  await page.waitForTimeout(1200); // o tempo de guardar
  await page.reload();
  await expect(leitor).toHaveCSS("background-color", "rgb(23, 17, 11)");
  await page.getByRole("button", { name: "Ajustes" }).click();
  await page.getByRole("button", { name: "Fundo: Branco" }).click();
  await expect(leitor).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(chave).not.toBeChecked();
  await chave.click();
  await page.waitForTimeout(1200);

  await adicionar(page, "iracema.pdf", pdf(["Verdes mares bravios", "de minha terra natal,", "onde canta a jandaia"]));
  await page.getByRole("link", { name: "Ler agora" }).click();
  await expect(page.locator(".leitor-folha canvas").first()).toBeVisible();
  await expect(page.locator(".leitor-papel")).toHaveCSS("filter", /invert\(1\)/);
  await foto(page, "noite-pdf");
  await lua.click();
  await expect(page.locator(".leitor-papel")).toHaveCSS("filter", "none");
  await page.getByRole("button", { name: "Voltar para o livro" }).click();
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#F6F5F2");
});

test("adicionar mostra onde achar o livro, e Configurações leva ao WhatsApp", async ({ page }) => {
  await abrirConta(page, minhaConta());
  await page.goto("/adicionar");
  await page.getByRole("searchbox", { name: "Título ou autor" }).fill("dom casmurro");
  await expect(page.getByRole("link", { name: /Dom Casmurro.*Baixar grátis/ })).toHaveAttribute("href", "https://www.gutenberg.org/ebooks/55752");
  await expect(page.getByRole("link", { name: "Procurar dom casmurro em Wikisource" })).toHaveAttribute("href", /search=dom\+casmurro/);
  await expect(page.locator(".fonte")).toHaveCount(7);
  for (const f of await page.locator(".fonte").all()) await expect(f).toHaveAttribute("rel", "noopener noreferrer");
  await foto(page, "adicionar-achar", true);

  await page.goto("/configuracoes");
  const zap = page.getByRole("link", { name: "Avisar pelo WhatsApp" });
  await zap.scrollIntoViewIfNeeded();
  const link = new URL((await zap.getAttribute("href"))!);
  expect(link.host + link.pathname).toMatch(/^wa\.me\/55\d{10,11}$/);
  expect(link.searchParams.get("text")).toContain("Achei um problema no app da Devora");
  await foto(page, "configuracoes-zap", true);
});

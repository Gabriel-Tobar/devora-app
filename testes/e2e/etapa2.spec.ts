import { expect, test } from "@playwright/test";
import { CAPA_QUEBRADA, abrirConta, epub, foto, limpar, minhaConta, pdf, PNG } from "./apoio";

test.describe.configure({ mode: "serial" });
test.beforeEach(async () => { await limpar(); });
test.afterAll(async () => { await limpar(); });

test("pasta, EPUB, conferir, livro, nota, anotação, trechos e apagar", async ({ page }) => {
  await abrirConta(page, minhaConta());
  await expect(page.getByText("Adicione seu primeiro livro")).toBeVisible();
  await foto(page, "hoje-vazia", true);
  await page.goto("/estante");
  await foto(page, "estante-vazia", true);

  await page.getByRole("button", { name: "Nova pasta" }).click();
  await page.getByLabel("Nome da pasta").fill("Clássicos");
  await page.getByRole("button", { name: "Criar e abrir" }).click();
  await expect(page.getByRole("heading", { name: "Clássicos" })).toBeVisible();
  await page.getByRole("link", { name: "Adicionar livro nesta pasta" }).click();

  await expect(page.getByRole("heading", { name: "No computador" })).toBeVisible();
  await foto(page, "adicionar", true);
  await page.locator('input[type="file"]').setInputFiles({ name: "x.epub", mimeType: "application/epub+zip", buffer: epub({ autor: "" }) });
  await expect(page.getByRole("heading", { name: "Confira o livro" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Principal" })).toBeHidden();
  await expect(page.getByLabel("Título")).toHaveValue("Dom Casmurro");
  await expect(page.getByLabel("Gênero")).toHaveValue("Romance");
  await expect(page.getByLabel("Páginas")).toHaveValue("10");
  await expect(page.locator(".capa img")).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Pasta" })).toHaveText("Clássicos");
  const salvar = page.getByRole("button", { name: "Salvar livro" });
  await expect(page.getByText("Falta: autor.")).toBeVisible();
  await expect(salvar).toBeDisabled();
  await page.getByLabel("Páginas").fill("0");
  await expect(page.getByText("Falta: autor, número de páginas.")).toBeVisible();
  await page.getByLabel("Páginas").fill("256");
  await foto(page, "conferir", true);
  await page.getByLabel("Autor").fill("Machado de Assis");
  await page.getByRole("combobox", { name: "Status" }).click();
  await foto(page, "lista-aberta");
  await page.getByRole("option", { name: "Devorando" }).click();
  await page.getByRole("button", { name: "Devorar", exact: true }).click();
  await page.getByLabel("Outra etiqueta").fill("Praia");
  await page.getByRole("button", { name: "Criar", exact: true }).click();
  await foto(page, "etiquetas", true);
  await salvar.click();

  await expect(page).toHaveURL(/\/livro\//);
  await expect(page.getByRole("heading", { name: "Dom Casmurro" })).toBeVisible();
  await page.getByRole("button", { name: "4 de 5" }).click();
  await expect(page.getByRole("button", { name: "4 de 5" })).toHaveAttribute("aria-pressed", "true");
  await page.getByLabel("Nova anotação").fill("Capitu e os olhos de ressaca.");
  await page.getByLabel("Página (opcional)").fill("84");
  await page.getByRole("button", { name: "Salvar anotação" }).click();
  await expect(page.getByText("pág. 84")).toBeVisible();
  await foto(page, "livro", true);
  const url = page.url();

  await page.goto("/trechos");
  await expect(page.getByText("Capitu e os olhos de ressaca.")).toBeVisible();
  await page.getByRole("link", { name: "Grifos", exact: true }).click();
  await expect(page.getByText("Nenhum grifo ainda")).toBeVisible();

  await page.goto("/");
  await expect(page.getByText("Devorando agora")).toBeVisible();
  await foto(page, "hoje-cheia", true);
  await page.goto("/estante");
  await expect(page.getByRole("link", { name: /Clássicos.*1 livro/ })).toBeVisible();
  await foto(page, "estante-cheia", true);

  await page.goto(url);
  await page.getByRole("button", { name: "Já terminei" }).click();
  await expect(page.getByText("Página 256 de 256")).toBeVisible();
  await expect(page.getByRole("button", { name: "Já terminei" })).toHaveCount(0);

  await page.getByRole("link", { name: "Editar livro" }).click();
  await page.getByLabel("Título").fill("Dom Casmurro, edição nova");
  await expect(page.getByRole("button", { name: /Capa pronta/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Praia" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Devorar", exact: true }).click();
  await page.getByRole("button", { name: "Salvar livro" }).click();
  await expect(page.getByRole("heading", { name: "Dom Casmurro, edição nova" })).toBeVisible();
  await expect(page.locator(".etiquetas li")).toHaveText(["Praia"]);
  await expect(page.getByText("Capitu e os olhos de ressaca.")).toBeVisible();

  await page.getByRole("link", { name: "Editar livro" }).click();
  await page.getByRole("button", { name: "Apagar livro" }).click();
  await page.getByRole("button", { name: "Apagar", exact: true }).click();
  await expect(page).toHaveURL("/estante");
  await expect(page.getByText("Sua estante está esperando")).toBeVisible();
});

test("EPUB com capa quebrada entra com uma capa pronta", async ({ page }) => {
  await abrirConta(page, minhaConta());
  await page.goto("/adicionar");
  await page.locator('input[type="file"]').setInputFiles({ name: "x.epub", mimeType: "application/epub+zip", buffer: epub({ capa: CAPA_QUEBRADA }) });
  await expect(page.locator(".capa-pronta")).toBeVisible();
  await page.getByRole("button", { name: "Salvar livro" }).click();
  await expect(page).toHaveURL(/\/livro\//);
  await expect(page.getByRole("heading", { name: "Dom Casmurro" })).toBeVisible();
});

test("PDF entra com páginas; DRM e arquivo falso são recusados", async ({ page }) => {
  await abrirConta(page, minhaConta());
  await page.goto("/adicionar");
  const campo = page.locator('input[type="file"]');
  await campo.setInputFiles({ name: "protegido.epub", mimeType: "application/epub+zip", buffer: epub({ drm: true }) });
  await expect(page.getByText("tem proteção (DRM)")).toBeVisible();
  await campo.setInputFiles({ name: "falso.pdf", mimeType: "application/pdf", buffer: Buffer.from("isto não é pdf") });
  await expect(page.getByText("PDF parece danificado")).toBeVisible();
  await campo.setInputFiles({ name: "iracema.pdf", mimeType: "application/pdf", buffer: pdf() });
  await expect(page.getByLabel("Título")).toHaveValue("Iracema");
  await expect(page.getByLabel("Autor")).toHaveValue("Alencar");
  await expect(page.getByLabel("Páginas")).toHaveValue("2");
  await expect(page.locator(".capa img")).toBeVisible();
  await expect(page.getByText("Falta: gênero.")).toBeVisible();
});

test("foto de perfil e ajustes de leitura ficam salvos", async ({ page }) => {
  await abrirConta(page, minhaConta());
  await page.goto("/perfil");
  await page.locator('input[type="file"]').setInputFiles({ name: "eu.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByText("Foto atualizada.")).toBeVisible();
  await expect(page.locator(".conteudo .avatar img")).toBeVisible();
  await page.getByRole("button", { name: "Tirar foto" }).click();
  await expect(page.getByText("Foto removida.")).toBeVisible();

  await page.getByRole("link", { name: "Configurações" }).filter({ visible: true }).click();
  await page.getByRole("button", { name: "Aumentar texto" }).click();
  await page.getByRole("button", { name: "Fundo: Preto" }).click();
  await expect(page.getByText("cores são parecidas")).toBeVisible();
  await page.getByRole("button", { name: "Letra: Clara" }).click();
  await foto(page, "configuracoes", true);
  await page.getByRole("button", { name: "Salvar ajustes" }).click();
  await expect(page.getByText("Ajustes salvos.")).toBeVisible();
  await page.reload();
  await expect(page.locator(".previa")).toHaveCSS("font-size", "20px");
  await expect(page.locator(".previa")).toHaveCSS("background-color", "rgb(20, 20, 20)");
});

test("pastas: renomear, apagar uma, apagar todas e trazer de volta", async ({ page }) => {
  await abrirConta(page, minhaConta());
  await page.goto("/estante?nova=1");
  await page.getByLabel("Nome da pasta").fill("Fantasia");
  await page.getByRole("button", { name: "Criar e abrir" }).click();
  await expect(page.getByRole("heading", { name: "Fantasia" })).toBeVisible();
  await page.getByRole("link", { name: "Editar pastas" }).click();
  await foto(page, "editar-pastas", true);
  const linha = (nome: string) => page.getByRole("listitem").filter({ has: page.getByRole("button", { name: `Salvar nome de ${nome}` }) });
  await linha("Todos os livros").getByLabel("Nome da pasta").fill("Tudo");
  await page.getByRole("button", { name: "Salvar nome de Todos os livros" }).click();
  await expect(linha("Tudo")).toBeVisible();
  await linha("Fantasia").getByLabel("Nome da pasta").fill("Magia");
  await page.getByRole("button", { name: "Salvar nome de Fantasia" }).click();
  await expect(linha("Magia")).toBeVisible();
  await page.getByRole("button", { name: "Apagar Quero ler" }).click();
  await page.getByRole("button", { name: "Apagar", exact: true }).click();
  await expect(linha("Quero ler")).toHaveCount(0);
  await page.goto("/estante");
  await expect(page.locator(".pasta-nome strong")).toHaveText(["Tudo", "Magia"]);
  await page.getByRole("link", { name: "Editar pastas" }).click();
  await page.getByRole("button", { name: "Apagar todas as pastas" }).click();
  await page.getByRole("button", { name: "Apagar", exact: true }).click();
  await expect(page.getByText("Nenhuma pasta.")).toBeVisible();
  await page.getByRole("button", { name: "Trazer de volta" }).click();
  await expect(linha("Tudo")).toBeVisible();
  await expect(linha("Quero ler")).toBeVisible();
  await expect(linha("Magia")).toHaveCount(0);
});

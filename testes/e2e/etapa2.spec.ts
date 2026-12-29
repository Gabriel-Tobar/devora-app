import { strToU8, zipSync } from "fflate";
import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { conta, entrar, foto, minhaConta } from "./apoio";

// PNG 20 x 30 azul, para servir de capa e de foto.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAABQAAAAeCAIAAACjcKk8AAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAKElEQVQ4jWMwDl1FNmIY1bxqNMBWjSaSVaMZY9VoYRA6WhiEDs/CAADo7M1P/MjsYQAAAABJRU5ErkJggg==", "base64");
const CAPA_QUEBRADA = PNG.subarray(0, 60);

function epub({ autor = "Machado de Assis", drm = false, capa = PNG } = {}) {
  return Buffer.from(zipSync({
    mimetype: strToU8("application/epub+zip"),
    "META-INF/container.xml": strToU8('<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/livro.opf"/></rootfiles></container>'),
    ...(drm ? { "META-INF/encryption.xml": strToU8('<encryption><EncryptedData><EncryptionMethod Algorithm="http://www.w3.org/2001/04/xmlenc#aes128-cbc"/></EncryptedData></encryption>') } : {}),
    "OEBPS/livro.opf": strToU8(`<package xmlns="http://www.idpf.org/2007/opf" xmlns:dc="http://purl.org/dc/elements/1.1/"><metadata><dc:title>Dom Casmurro</dc:title>${autor ? `<dc:creator>${autor}</dc:creator>` : ""}<dc:subject>Romance</dc:subject></metadata><manifest><item id="c" href="img/capa%20um.png" media-type="image/png" properties="cover-image"/><item id="t" href="t.xhtml" media-type="application/xhtml+xml"/></manifest></package>`),
    "OEBPS/img/capa um.png": new Uint8Array(capa),
    "OEBPS/t.xhtml": strToU8("<p>texto</p>".repeat(2000)),
  }));
}

function pdf() {
  const partes = ["<</Type/Catalog/Pages 2 0 R>>", "<</Type/Pages/Kids[3 0 R 4 0 R]/Count 2>>",
    "<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 300]>>", "<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 300]>>", "<</Title(Iracema)/Author(Alencar)>>"];
  let s = "%PDF-1.4\n";
  const pos = partes.map((p, i) => { const o = s.length; s += `${i + 1} 0 obj${p}endobj\n`; return o; });
  const x = s.length;
  s += `xref\n0 6\n0000000000 65535 f \n${pos.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer<</Size 6/Root 1 0 R/Info 5 0 R>>\nstartxref\n${x}\n%%EOF`;
  return Buffer.from(s);
}

async function limpar() {
  const c = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
  const { email, senha } = conta(minhaConta());
  const { data, error } = await c.auth.signInWithPassword({ email, password: senha });
  if (error) throw error;
  const id = data.user.id;
  await Promise.all([c.from("books").delete().eq("user_id", id), c.from("folders").delete().eq("user_id", id),
    c.from("profiles").update({ foto_path: null, preferencias_leitor: {} }).eq("id", id)]);
  for (const b of ["livros", "capas", "fotos"]) {
    const { data: arquivos } = await c.storage.from(b).list(id);
    if (arquivos?.length) await c.storage.from(b).remove(arquivos.map((a) => `${id}/${a.name}`));
  }
}

test.describe.configure({ mode: "serial" });
test.beforeEach(async () => { await limpar(); });
test.afterAll(async () => { await limpar(); });

test("pasta, EPUB, conferir, livro, nota, anotação, trechos e apagar", async ({ page }) => {
  await entrar(page, minhaConta());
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
  await expect(page.getByLabel("Pasta")).toHaveValue(/.{36}/);
  const salvar = page.getByRole("button", { name: "Salvar livro" });
  await expect(page.getByText("Falta: autor.")).toBeVisible();
  await expect(salvar).toBeDisabled();
  await page.getByLabel("Páginas").fill("0");
  await expect(page.getByText("Falta: autor, número de páginas.")).toBeVisible();
  await page.getByLabel("Páginas").fill("256");
  await foto(page, "conferir", true);
  await page.getByLabel("Autor").fill("Machado de Assis");
  await page.getByLabel("Status").selectOption("devorando");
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
  await page.getByRole("button", { name: "Capa pronta: branco" }).click();
  await page.getByRole("button", { name: "Salvar livro" }).click();
  await expect(page.getByRole("heading", { name: "Dom Casmurro, edição nova" })).toBeVisible();
  await expect(page.locator(".livro-cabeca .capa-branco")).toBeVisible();
  await expect(page.getByText("Capitu e os olhos de ressaca.")).toBeVisible();

  await page.getByRole("link", { name: "Editar livro" }).click();
  await page.getByRole("button", { name: "Apagar livro" }).click();
  await page.getByRole("button", { name: "Apagar", exact: true }).click();
  await expect(page).toHaveURL("/estante");
  await expect(page.getByText("Sua estante está esperando")).toBeVisible();
});

test("EPUB com capa quebrada entra com uma capa pronta", async ({ page }) => {
  await entrar(page, minhaConta());
  await page.goto("/adicionar");
  await page.locator('input[type="file"]').setInputFiles({ name: "x.epub", mimeType: "application/epub+zip", buffer: epub({ capa: CAPA_QUEBRADA }) });
  await expect(page.locator(".capa-pronta")).toBeVisible();
  await page.getByRole("button", { name: "Salvar livro" }).click();
  await expect(page).toHaveURL(/\/livro\//);
  await expect(page.getByRole("heading", { name: "Dom Casmurro" })).toBeVisible();
});

test("PDF entra com páginas; DRM e arquivo falso são recusados", async ({ page }) => {
  await entrar(page, minhaConta());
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
  await entrar(page, minhaConta());
  await page.goto("/perfil");
  await page.locator('input[type="file"]').setInputFiles({ name: "eu.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByText("Foto atualizada.")).toBeVisible();
  await expect(page.locator(".conteudo .avatar img")).toBeVisible();
  await page.getByRole("button", { name: "Tirar foto" }).click();
  await expect(page.getByText("Foto removida.")).toBeVisible();

  await page.locator(".conteudo").getByRole("link", { name: "Configurações" }).click();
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

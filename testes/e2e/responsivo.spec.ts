import { expect, test } from "@playwright/test";
import { abrirConta, epub, foto, limpar, minhaConta } from "./apoio";

test.describe.configure({ mode: "serial" });
test.beforeEach(async () => { await limpar(); });
test.afterAll(async () => { await limpar(); });

const LARGURAS = [320, 360, 430, 600, 768, 1024, 1280, 1920];

test("nenhuma tela passa da largura, de 320 a 1920", async ({ page }) => {
  test.skip(test.info().project.name !== "laptop", "este teste já muda o tamanho sozinho");
  test.setTimeout(150_000);
  await abrirConta(page, minhaConta());
  await page.goto("/adicionar");
  await page.locator('input[type="file"]').setInputFiles({ name: "x.epub", mimeType: "application/epub+zip", buffer: epub() });
  await page.getByLabel("Título").fill("Otorrinolaringologicamente e outras palavras compridas demais para caber em uma linha");
  await page.getByRole("combobox", { name: "Status" }).click();
  await page.getByRole("option", { name: "Devorando" }).click();
  await page.getByRole("button", { name: "Salvar livro" }).click();
  await expect(page).toHaveURL(/\/livro\//);
  const livro = new URL(page.url()).pathname;
  await page.getByRole("button", { name: "Favorito", exact: true }).click();
  await expect(page.getByText("está nos seus favoritos")).toBeVisible();
  await page.goto("/comunidade");
  await page.getByRole("textbox", { name: "Nova publicação" }).fill(`Otorrinolaringologicamente${"o".repeat(120)}`);
  await page.getByRole("combobox").click();
  await page.getByRole("option", { name: /Otorrino/ }).click();
  await page.getByRole("button", { name: "Colocar link" }).click();
  await page.getByLabel("Link", { exact: true }).fill(`exemplo.com/${"caminho".repeat(20)}`);
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText("Publicado.")).toBeVisible();
  await page.goto("/perfil");
  const eu = (await page.getByRole("link", { name: "Ver meu perfil" }).getAttribute("href"))!.split("/").pop();
  const falhas: string[] = [];
  for (const rota of ["/", "/estante", "/estante/pastas", "/estante/todos", "/adicionar", "/comunidade", "/comunidade?busca=otorrino", "/classificacao", "/classificacao?ver=elo", "/termos", `/comunidade/perfil/${eu}`, "/perfil", "/configuracoes", livro, `${livro}/editar`, `${livro}/ler`]) {
    await page.goto(rota);
    await expect(page.locator(rota.endsWith("/ler") ? ".leitor-pe" : "main h1, main h2").first()).toBeAttached();
    for (const width of LARGURAS) {
      await page.setViewportSize({ width, height: width < 700 ? 740 : 900 });
      const sobra = await page.evaluate(() => {
        const largura = document.documentElement.clientWidth;
        const fora = [...document.querySelectorAll<HTMLElement>("button, a, input, textarea, h1, h2, h3, p, .cartao, .menu")]
          .filter((e) => !e.closest(".leitor-palco, .so-leitor") && e.getClientRects().length && getComputedStyle(e).position !== "absolute")
          .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 2 && (r.right > largura + 1 || r.left < -1); });
        return document.documentElement.scrollWidth > largura ? "rolagem lateral" : fora[0]?.outerHTML.slice(0, 90);
      });
      if (sobra) falhas.push(`${rota} em ${width}: ${sobra}`);
      if (rota === "/" && [320, 768, 1280].includes(width)) await foto(page, `hoje-${width}`, true);
      if (["/perfil", "/adicionar"].includes(rota) && [320, 768, 1920].includes(width)) await foto(page, `${rota.slice(1)}-${width}`, true);
      if (rota === "/classificacao" && [320, 768, 1024, 1920].includes(width)) await foto(page, `classificacao-${width}`);
      if (rota === "/comunidade" && [320, 768, 1024, 1280, 1920].includes(width)) await foto(page, `comunidade-${width}`);
    }
  }
  expect(falhas).toEqual([]);
});

test("próxima mordida: quero ler, já li, não curti", async ({ page }) => {
  await abrirConta(page, minhaConta());
  const cartao = page.locator(".mordida"), titulo = cartao.locator("h3");
  const responder = async (nome: string) => {
    const antes = (await titulo.textContent())!;
    await cartao.getByRole("button", { name: nome }).click();
    await expect(titulo).not.toHaveText(antes);
    return antes;
  };
  await expect(page.getByText("Dica do dia")).toBeVisible();
  await expect(cartao.locator(".mordida-resumo")).not.toBeEmpty();
  await foto(page, "mordida", true);
  const quero = await responder("Quero ler");
  const li = await responder("Já li");
  const nao = await responder("Não curti");
  await page.reload();
  expect([quero, li, nao]).not.toContain(await titulo.textContent());
  await page.goto("/estante/quero-ler");
  await expect(page.getByRole("img", { name: new RegExp(`Capa de ${quero}`) })).toBeVisible();
  await expect(page.getByText("Devorado", { exact: true })).toBeVisible();
  await expect(page.locator(".grade-livros > li")).toHaveCount(2);
  await page.getByRole("img", { name: new RegExp(`Capa de ${quero}`) }).click();
  await expect(page.getByRole("link", { name: "Adicionar arquivo" })).toBeVisible();
});

test("dá para instalar: manifesto e ícones", async ({ request }) => {
  const m = await (await request.get("/manifest.webmanifest")).json();
  expect(m.display).toBe("standalone");
  for (const i of m.icons) expect((await request.get(i.src)).headers()["content-type"]).toBe("image/png");
});

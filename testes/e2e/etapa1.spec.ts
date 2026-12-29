import { expect, test, type Page } from "@playwright/test";

type Letra = "A" | "B" | "C";
const conta = (l: Letra) => ({ email: process.env[`E2E_EMAIL_${l}`]!, senha: process.env[`E2E_SENHA_${l}`]! });
const foto = (page: Page, nome: string) =>
  page.screenshot({ path: `capturas/${test.info().project.name}-${nome}.png`, animations: "disabled" });

async function entrar(page: Page, l: Letra) {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(conta(l).email);
  await page.getByLabel("Senha").fill(conta(l).senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { name: "Qual vai ser o próximo?" })).toBeVisible();
}

test("sem login, toda tela leva ao login e o menu não aparece", async ({ page }) => {
  for (const rota of ["/", "/estante", "/adicionar", "/trechos", "/perfil", "/nova-senha"]) {
    await page.goto(rota);
    await expect(page).toHaveURL(/\/login$/);
  }
  await expect(page.getByRole("navigation")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await foto(page, "login");
  expect(await (await page.request.get("/login")).text()).not.toContain("Abrindo sua estante");
});

test("senha errada avisa e mantém o e-mail", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(conta("A").email);
  await page.getByLabel("Senha").fill("senha-errada");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("E-mail ou senha incorretos.")).toBeVisible();
  await expect(page.getByLabel("E-mail")).toHaveValue(conta("A").email);
});

test("esqueci a senha abre e volta", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("link", { name: "Esqueci a senha" }).click();
  await expect(page.getByRole("button", { name: "Enviar link" })).toBeVisible();
  await page.getByRole("link", { name: "Voltar" }).click();
  await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
});

test("link de senha vencido avisa no login", async ({ page }) => {
  await page.goto("/auth/confirm?token_hash=invalido&type=recovery&next=/nova-senha");
  await expect(page.getByText("Esse link venceu")).toBeVisible();
});

test("as duas contas entram e cada uma vê só o seu perfil", async ({ browser }) => {
  for (const [l, outra] of [["A", "B"], ["B", "A"]] as const) {
    const contexto = await browser.newContext();
    const page = await contexto.newPage();
    await entrar(page, l);
    await page.getByRole("link", { name: "Perfil" }).click();
    await expect(page.getByLabel("E-mail")).toHaveValue(conta(l).email);
    expect(await page.content()).not.toContain(conta(outra).email);
    await contexto.close();
  }
});

test("menu: cinco círculos de 52 px que não encostam, ativo em laranja", async ({ page }) => {
  await entrar(page, "A");
  await page.evaluate(() => document.fonts.ready);
  await foto(page, "hoje");
  const nav = page.getByRole("navigation", { name: "Principal" });
  const caixas = [];
  for (const nome of ["Hoje", "Estante", "Adicionar", "Trechos", "Perfil"]) {
    const link = nav.getByRole("link", { name: nome });
    const c = (await link.boundingBox())!;
    expect([Math.round(c.width), Math.round(c.height)]).toEqual([52, 52]);
    caixas.push(c);
  }
  const vertical = test.info().project.name === "laptop";
  for (let i = 1; i < 5; i++) {
    const [p, q] = [caixas[i - 1], caixas[i]];
    expect(vertical ? q.y - p.y - 52 : q.x - p.x - 52).toBeGreaterThanOrEqual(8);
  }
  const { width, height } = page.viewportSize()!;
  if (vertical) expect(caixas[0].x + 52).toBeLessThan(100);
  else {
    expect(caixas[0].y).toBeGreaterThan(height - 100);
    expect(caixas[0].x + caixas[4].x + 52).toBeCloseTo(width, -1);
  }
  for (const [nome, rota] of [["Estante", "/estante"], ["Adicionar", "/adicionar"], ["Trechos", "/trechos"], ["Perfil", "/perfil"]]) {
    await nav.getByRole("link", { name: nome }).click();
    await expect(page).toHaveURL(rota);
    await expect(nav.locator('[aria-current="page"]')).toHaveAccessibleName(nome);
  }
  await expect(page.getByLabel("Nome")).toBeVisible();
  await foto(page, "perfil");
});

test("perfil salva o nome e sair encerra a sessão", async ({ page }) => {
  // Uma conta por tamanho de tela: os três rodam ao mesmo tempo e editam o perfil.
  await entrar(page, ({ celular: "A", tablet: "B", laptop: "C" } as const)[test.info().project.name as "celular"]);
  await page.goto("/perfil");
  const nome = `Teste ${test.info().project.name}`;
  await page.getByLabel("Nome").fill(nome);
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText("Salvo.")).toBeVisible();
  await expect(page.getByLabel("Nome")).toHaveValue(nome);
  await page.getByRole("button", { name: "Sair da conta" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/perfil");
  await expect(page).toHaveURL(/\/login$/);
});

test("componentes: tamanhos, desativado e capa em duas camadas", async ({ page }) => {
  await page.goto("/componentes");
  for (const b of await page.locator(".bt").all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(48);
  await expect(page.getByRole("button", { name: "Desativado" })).toHaveCSS("background-color", "rgb(222, 219, 213)");
  const cor = page.locator(".capa-cor").first();
  await expect(cor).toHaveCSS("clip-path", "inset(67% 0px 0px)");
  await expect(page.getByRole("progressbar", { name: "Progresso", exact: true })).toHaveAttribute("aria-valuenow", "33");
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `capturas/${test.info().project.name}-componentes.png`, fullPage: true, animations: "disabled" });
  await page.goto("/componentes?tela=carregamento");
  await expect(page.getByText("Abrindo sua estante")).toHaveCount(1); // a transição terminou
  await expect(page.getByText("Abrindo sua estante")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await foto(page, "carregamento");
});

test("botão enche de baixo para cima e respeita movimento reduzido", async ({ page }) => {
  test.skip(test.info().project.name !== "laptop", "passar o mouse só existe no laptop");
  await page.goto("/componentes");
  const botao = page.getByRole("button", { name: "Principal" }).first();
  const altura = () => botao.evaluate((e) => new DOMMatrix(getComputedStyle(e, "::before").transform).m42);
  expect(await altura()).toBeGreaterThan(48);
  await botao.hover();
  await expect.poll(altura).toBeLessThan(0);
  await expect(botao).toHaveCSS("color", "rgb(255, 255, 255)");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await botao.evaluate((e) => parseFloat(getComputedStyle(e, "::before").transitionDuration))).toBeLessThan(0.001);
});

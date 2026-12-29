import { expect, test } from "@playwright/test";
import { conta, entrar, foto, minhaConta } from "./apoio";


test("sem login, toda tela leva ao login e o menu não aparece", async ({ page }) => {
  for (const rota of ["/", "/estante", "/adicionar", "/comunidade", "/comunidade?busca=x", "/classificacao", "/perfil", "/nova-senha"]) {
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
  await page.getByLabel("Senha", { exact: true }).fill("senha-errada");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("E-mail ou senha incorretos.")).toBeVisible();
  await expect(page.getByLabel("E-mail")).toHaveValue(conta("A").email);
});

test("esqueci a senha abre e volta", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("link", { name: "Esqueci minha senha" }).click();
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
    await page.getByRole("link", { name: test.info().project.name === "laptop" ? /^Perfil, / : "Perfil", exact: true }).click();
    await expect(page.getByLabel("E-mail")).toHaveValue(conta(l).email);
    expect(await page.content()).not.toContain(conta(outra).email);
    await contexto.close();
  }
});

test("menu: círculos embaixo, aberto com nomes no laptop", async ({ page }) => {
  await entrar(page, "A");
  await page.evaluate(() => document.fonts.ready);
  await foto(page, "hoje");
  const nav = page.getByRole("navigation", { name: "Principal" });
  const caixas = [];
  for (const nome of ["Hoje", "Estante", "Adicionar", "Comunidade", "Classificação"]) {
    const link = nav.getByRole("link", { name: nome, exact: true });
    const c = (await link.boundingBox())!;
    expect(Math.round(c.height)).toBe(52);
    if (test.info().project.name === "laptop") expect(await link.innerText()).toContain(nome);
    else expect(Math.round(c.width)).toBe(52);
    caixas.push(c);
  }
  const vertical = test.info().project.name === "laptop";
  for (let i = 1; i < 5; i++) {
    const [p, q] = [caixas[i - 1], caixas[i]];
    expect(vertical ? q.y - p.y - 52 : q.x - p.x - 52).toBeGreaterThanOrEqual(vertical ? 4 : 8);
  }
  const { width, height } = page.viewportSize()!;
  if (vertical) expect(caixas[0].x + caixas[0].width).toBeLessThan(260);
  else {
    expect(caixas[0].y).toBeGreaterThan(height - 100);
    expect(caixas[0].x + caixas[4].x + 52).toBeCloseTo(width, -1);
  }
  for (const [nome, rota] of [["Estante", "/estante"], ["Adicionar", "/adicionar"], ["Comunidade", "/comunidade"], ["Classificação", "/classificacao"]]) {
    await nav.getByRole("link", { name: nome, exact: true }).click();
    await expect(page).toHaveURL(rota);
    await expect(nav.locator('[aria-current="page"]')).toHaveAccessibleName(nome);
  }
  await expect(page.getByRole("heading", { level: 1, name: "Classificação" })).toBeVisible();

  // O perfil saiu do menu: foto no alto, à direita, ou embaixo de Configurações no laptop.
  const perfil = page.getByRole("link", { name: vertical ? /^Perfil, / : "Perfil", exact: true });
  const p = (await perfil.boundingBox())!;
  if (vertical) {
    const ajustes = (await nav.getByRole("link", { name: "Configurações" }).boundingBox())!;
    expect(p.y).toBeGreaterThan(ajustes.y + ajustes.height);
    expect(p.y + p.height).toBeLessThanOrEqual(height);
  } else {
    expect(p.y).toBeLessThan(60);
    expect(p.x + p.width).toBeGreaterThan(width - 60);
    expect(p.width).toBeGreaterThanOrEqual(44);
  }
  await perfil.click();
  await expect(page).toHaveURL("/perfil");
  await expect(perfil).toHaveAttribute("aria-current", "page");
  await expect(page.getByLabel("Nome", { exact: true })).toBeVisible();
  await foto(page, "perfil");
});

test("perfil salva o nome e sair encerra a sessão", async ({ page }) => {
  // Uma conta por tamanho de tela: os três rodam ao mesmo tempo e editam o perfil.
  await entrar(page, minhaConta());
  await page.goto("/perfil");
  const nome = `Teste ${test.info().project.name}`;
  await page.getByLabel("Nome", { exact: true }).fill(nome);
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(page.getByText("Salvo.")).toBeVisible();
  await expect(page.getByLabel("Nome", { exact: true })).toHaveValue(nome);
  await page.getByRole("button", { name: "Sair da conta" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/perfil");
  await expect(page).toHaveURL(/\/login$/);
});

test("login: cartão no meio e a cor segue o mouse", async ({ page }) => {
  await page.goto("/login");
  const c = (await page.locator(".acesso-cartao").boundingBox())!;
  const { width, height } = page.viewportSize()!;
  expect(Math.abs(c.x + c.width / 2 - width / 2)).toBeLessThan(2);
  expect(Math.abs(c.y + c.height / 2 - height / 2)).toBeLessThan(2);
  if (test.info().project.name !== "laptop") return;
  await expect(page.locator(".manchas")).toHaveAttribute("data-segue", "sim");
  await page.mouse.move(250, 200);
  const x = () => page.locator(".manchas span").first().evaluate((e) => { const r = e.getBoundingClientRect(); return r.x + r.width / 2; });
  await expect.poll(x).toBeLessThan(260);
  await foto(page, "login-mouse");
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

test("botão enche com bolhas e respeita movimento reduzido", async ({ page }) => {
  test.skip(test.info().project.name !== "laptop", "passar o mouse só existe no laptop");
  await page.goto("/componentes");
  const botao = page.getByRole("button", { name: "Principal" }).first();
  const altura = () => botao.evaluate((e) => parseFloat(getComputedStyle(e, "::before").getPropertyValue("--b1")));
  expect(await altura()).toBe(0);
  await botao.hover();
  await expect.poll(altura, { intervals: [50] }).toBeGreaterThan(5);
  await botao.screenshot({ path: "capturas/bolhas.png" });
  await expect.poll(altura).toBe(60);
  await expect(botao).toHaveCSS("color", "rgb(20, 20, 20)");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await botao.evaluate((e) => parseFloat(getComputedStyle(e, "::before").transitionDuration))).toBeLessThan(0.001);
});

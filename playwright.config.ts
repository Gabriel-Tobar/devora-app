import { defineConfig } from "@playwright/test";

process.loadEnvFile(".env.local");
const PORTA = 3100;
// Para usar um servidor que já está ligado: E2E_URL=http://localhost:3000
const URL_APP = process.env.E2E_URL ?? `http://localhost:${PORTA}`;

export default defineConfig({
  testDir: "testes/e2e",
  fullyParallel: true,
  workers: 3,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: "list",
  // A abertura tem teste próprio; nos outros ela só atrasaria.
  use: { storageState: { cookies: [], origins: [{ origin: URL_APP, localStorage: [{ name: "abertura", value: "nao" }] }] }, baseURL: URL_APP, locale: "pt-BR", deviceScaleFactor: 2 },
  webServer: { command: `npx next dev -p ${PORTA}`, url: `${URL_APP}/login`, reuseExistingServer: true, timeout: 90_000 },
  projects: [
    { name: "celular", use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
    { name: "tablet", use: { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true } },
    { name: "laptop", use: { viewport: { width: 1440, height: 900 } } },
  ],
});

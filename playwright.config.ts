import { defineConfig } from "@playwright/test";

process.loadEnvFile(".env.local");
const PORTA = 3100;

export default defineConfig({
  testDir: "testes/e2e",
  fullyParallel: true,
  workers: 3,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: "list",
  use: { baseURL: `http://localhost:${PORTA}`, locale: "pt-BR", deviceScaleFactor: 2 },
  webServer: { command: `npx next dev -p ${PORTA}`, url: `http://localhost:${PORTA}/login`, reuseExistingServer: true, timeout: 90_000 },
  projects: [
    { name: "celular", use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
    { name: "tablet", use: { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true } },
    { name: "laptop", use: { viewport: { width: 1440, height: 900 } } },
  ],
});

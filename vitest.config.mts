import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["testes/{banco,unidade}/**/*.test.{ts,tsx}"], testTimeout: 20000, hookTimeout: 60000 },
});

import { defineConfig } from "vitest/config";

// Fala com o Supabase de verdade, com as contas de teste do .env.local.
process.loadEnvFile(".env.local");
export default defineConfig({ test: { include: ["testes/real/**/*.test.ts"], testTimeout: 20000, hookTimeout: 30000 } });

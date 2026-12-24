// Configuración de Vitest para tests unitarios e integración.
import { fileURLToPath } from "node:url"
import { defineConfig } from "vitest/config"

// Test runner config shared by npm, pnpm and bun.
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    // Integration tests reset the test database schema; run files serially.
    fileParallelism: false,
  },
})

import { fileURLToPath } from "node:url"
import { defineConfig } from "vitest/config"

// Used when the template is adapted to Node (npm/pnpm); Bun ignores this file.
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
  },
})

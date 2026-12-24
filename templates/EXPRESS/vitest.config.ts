import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    environment: "node",
    // Integration tests reset the test database schema; run files serially.
    fileParallelism: false,
  },
})

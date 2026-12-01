import { defineConfig } from "vitest/config";

export default defineConfig({
  // Component tests compile TSX with the automatic JSX runtime.
  esbuild: { jsx: "automatic" },
  test: {
    environment: "node",
    include: ["tests/**/*.test.{ts,tsx}"],
    // Integration tests share one local database: run files one at a time.
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});

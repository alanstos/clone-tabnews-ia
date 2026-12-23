import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.js"],
    // Sobe o `next start` antes dos testes e o desliga no fim.
    globalSetup: ["tests/global-setup.js"],
    testTimeout: 15_000,
    // Falha o teste que terminar sem executar nenhum `expect`.
    expect: { requireAssertions: true },
  },
});

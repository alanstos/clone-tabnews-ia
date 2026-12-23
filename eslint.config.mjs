import { defineConfig, globalIgnores } from "eslint/config";
import js from "@eslint/js";
import nextVitals from "eslint-config-next/core-web-vitals";
import prettier from "eslint-config-prettier/flat";
import vitest from "@vitest/eslint-plugin";

const NO_MOCKS = "Mocks são proibidos nos testes (ver AGENTS.md).";

const eslintConfig = defineConfig([
  // Regras recomendadas do ESLint para JavaScript. Vem antes das do Next, que
  // definem o parser e os globais.
  {
    files: ["**/*.{js,jsx,mjs,cjs}"],
    plugins: { js },
    extends: ["js/recommended"],
  },
  ...nextVitals,
  // Regras do Vitest só nos arquivos de teste (mesmo padrão do vitest.config.mjs).
  {
    files: ["tests/**/*.test.js"],
    plugins: { vitest },
    rules: vitest.configs.recommended.rules,
  },
  // Proíbe mocks em toda a pasta de testes, inclusive nos arquivos auxiliares.
  {
    files: ["tests/**/*.{js,mjs,cjs}"],
    plugins: { vitest },
    rules: {
      "vitest/no-mocks-import": "error",
      "vitest/no-restricted-vi-methods": [
        "error",
        {
          fn: NO_MOCKS,
          spyOn: NO_MOCKS,
          when: NO_MOCKS,
          mock: NO_MOCKS,
          doMock: NO_MOCKS,
          hoisted: NO_MOCKS,
          importMock: NO_MOCKS,
          mockObject: NO_MOCKS,
          mocked: NO_MOCKS,
          stubGlobal: NO_MOCKS,
          stubEnv: NO_MOCKS,
        },
      ],
    },
  },
  // Desliga as regras de formatação do ESLint que conflitam com o Prettier.
  // Deve vir depois das demais configs.
  prettier,
  // Sobrescreve os ignores padrão do eslint-config-next.
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;

import { spawn } from "node:child_process";

// Porta diferente da 3000 para não colidir com um `npm run dev`/`npm start` aberto.
const PORT = process.env.TEST_PORT ?? "3100";
const BASE_URL = `http://localhost:${PORT}`;
const STARTUP_TIMEOUT_MS = 30_000;

async function waitForServer(server) {
  const deadline = Date.now() + STARTUP_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) {
      throw new Error(`next start encerrou com código ${server.exitCode}`);
    }
    try {
      await fetch(BASE_URL);
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  throw new Error(
    `Servidor não respondeu em ${BASE_URL} após ${STARTUP_TIMEOUT_MS} ms`,
  );
}

export default async function setup({ provide }) {
  // `next start` não lê o .env.development (só o `next dev` lê). Carrega aqui
  // para o servidor herdar; variáveis já definidas (ex.: no CI) têm prioridade.
  process.loadEnvFile(".env.development");

  // Usa o build de produção gerado por `next build` (ver script `test`).
  const server = spawn("npx", ["next", "start", "-p", PORT], {
    stdio: ["ignore", "inherit", "inherit"],
    // Grupo de processos próprio, para derrubar o `npx` e o `next` juntos.
    detached: true,
  });

  const stop = () => {
    try {
      process.kill(-server.pid, "SIGTERM");
    } catch {
      // Já encerrado.
    }
  };

  try {
    await waitForServer(server);
  } catch (error) {
    stop();
    throw error;
  }

  provide("baseURL", BASE_URL);

  // Teardown: roda ao fim dos testes, passando ou falhando.
  return stop;
}

import { Client } from "pg";

const CONNECTION_TIMEOUT_MS = 5_000;

function getClientConfig() {
  // Vercel (preview e produção) + Neon: a URL completa vem em DATABASE_URL,
  // ex.: postgresql://user:senha@host/db?sslmode=require.
  // O `pg` trata sslmode=require como verify-full (criptografa e valida o
  // certificado). `ssl: true` garante SSL mesmo se a URL vier sem sslmode;
  // se ela tiver sslmode, o da URL prevalece.
  if (process.env.DATABASE_URL) {
    return {
      connectionString: process.env.DATABASE_URL,
      ssl: true,
      connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
    };
  }

  // Desenvolvimento: Postgres local do Docker, variáveis do .env.development.
  return {
    host: process.env.POSTGRES_HOST,
    port: Number(process.env.POSTGRES_PORT),
    user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
    database: process.env.POSTGRES_DB,
    connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
  };
}

function getClient() {
  return new Client(getClientConfig());
}

// Abre uma conexão por consulta e sempre a fecha, para não deixar conexões
// penduradas no banco (funciona igual em servidor comum e em serverless).
export async function query(queryObject) {
  const client = getClient();
  try {
    await client.connect();
    return await client.query(queryObject);
  } finally {
    await client.end();
  }
}

export async function getDatabaseStatus() {
  const result = await query({
    text: `
      SELECT
        current_setting('server_version') AS version,
        current_setting('max_connections')::int AS max_connections,
        (
          SELECT count(*)::int FROM pg_stat_activity
          WHERE datname = current_database()
        ) AS opened_connections;
    `,
  });

  return result.rows[0];
}

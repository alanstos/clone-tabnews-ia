import { Client } from "pg";

function getClient() {
  return new Client({
    host: process.env.POSTGRES_HOST,
    port: Number(process.env.POSTGRES_PORT),
    user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
    database: process.env.POSTGRES_DB,
    connectionTimeoutMillis: 5_000,
  });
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
        (SELECT count(*)::int FROM pg_stat_activity WHERE datname = $1) AS opened_connections;
    `,
    values: [process.env.POSTGRES_DB],
  });

  return result.rows[0];
}

import { describe, expect, inject, test } from "vitest";

const baseURL = inject("baseURL");

describe("GET /api/v1/status", () => {
  test("retorna a data atual e as conexões do banco de dados", async () => {
    const response = await fetch(`${baseURL}/api/v1/status`);
    const body = await response.json();

    expect(response.status).toBe(200);

    const updatedAt = new Date(body.updated_at).toISOString();
    expect(body.updated_at).toBe(updatedAt);

    const { database } = body.dependencies;
    expect(database.version).toMatch(/^\d+\.\d+/);
    expect(database.max_connections).toBeGreaterThan(0);
    expect(database.opened_connections).toBeGreaterThanOrEqual(1);
    expect(database.opened_connections).toBeLessThanOrEqual(
      database.max_connections,
    );
  });
});

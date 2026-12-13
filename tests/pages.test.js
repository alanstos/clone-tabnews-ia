import { describe, expect, inject, test } from "vitest";

const baseURL = inject("baseURL");

describe("páginas", () => {
  test("a home retorna 200 e mostra TabNews", async () => {
    const response = await fetch(`${baseURL}/`);
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(html).toMatch(/tabnews/i);
  });

  test("um endereço que não existe retorna 404", async () => {
    const response = await fetch(`${baseURL}/rota/que/nao/existe`);

    expect(response.status).toBe(404);
  });
});

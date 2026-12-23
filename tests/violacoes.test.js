import { expect, test, vi } from "vitest";

test("usa um mock", () => {
  const variavelNaoUsada = 1;
  const mock = vi.fn(() => 42);

  expect(mock()).toBe(42);
});

test("tem um expect que nunca é executado", () => {
  [].forEach((item) => {
    expect(item).toBe(1);
  });
});

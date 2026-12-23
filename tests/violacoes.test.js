import { expect, test } from "vitest";

test("tem um expect que nunca é executado", () => {
  [].forEach((item) => {
    expect(item).toBe(1);
  });
});

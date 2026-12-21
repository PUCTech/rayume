import { expect, test } from "vitest";
import { barePath } from "./path";

test("the internal language segment is dropped, and only that", () => {
  expect(barePath("/en/settings/profile")).toBe("/settings/profile");
  expect(barePath("/pt-BR")).toBe("/");
  expect(barePath("/settings")).toBe("/settings");
  expect(barePath("/english")).toBe("/english");
});

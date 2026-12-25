import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { legal } from "./info";

// each new account saves LEGAL_VERSION as what it agreed to, so it has to move with the dates on the pages
test("the backend saves the legal version the pages show", () => {
  const [, y, m, d] = readFileSync("../backend/src/backend/routers/auth.py", "utf8").match(/^LEGAL_VERSION = date\((\d+), (\d+), (\d+)\)/m)!.map(Number);
  expect(new Date(y, m - 1, d).getTime()).toBe(Math.max(Date.parse(legal.termsUpdated), Date.parse(legal.privacyUpdated)));
});

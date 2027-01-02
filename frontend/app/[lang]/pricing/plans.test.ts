import { expect, test } from "vitest";
import { MONTHS, money, monthly, saved, total } from "./plans";

test("more months cost less each, more in total, and never a loss", () => {
  for (const currency of ["brl", "eur", "usd"] as const)
    for (const plan of ["plus", "pro"] as const)
      for (const m of MONTHS.slice(1)) {
        expect(monthly(plan, m, currency)).toBeLessThan(monthly(plan, m - 1, currency));
        expect(total(plan, m, currency)).toBeGreaterThan(total(plan, m - 1, currency));
        expect(total(plan, m, currency) + saved(plan, m, currency)).toBe(monthly(plan, 1, currency) * m);
      }
  expect([monthly("plus", 6, "brl"), total("plus", 6, "brl"), saved("plus", 6, "brl")]).toEqual([1990, 11940, 3000]);
  expect([monthly("plus", 6, "usd"), total("plus", 6, "usd"), total("pro", 6, "eur")]).toEqual([799, 4794, 9594]);
  expect(total("free", 6, "usd")).toBe(0);
  // 1 and then 1 is 2 bought together; past 6, a month costs what it does at 6
  expect([total("plus", 1, "brl", 1), saved("plus", 1, "brl", 1), total("plus", 1, "brl", 6), total("pro", 2, "brl", 5)]).toEqual([2290, 200, 1990, 3990 * 7 - 4190 * 5]);
});

test("a price says which money it is in, in both languages", () => {
  const plain = (...of: Parameters<typeof money>) => money(...of).replace(/\s/g, " ");
  expect([plain(2490, "brl", "en"), plain(2490, "brl", "pt-BR"), plain(0, "brl", "en")]).toEqual(["R$ 24,90", "R$ 24,90", "R$ 0"]);
  expect([plain(999, "usd", "en"), plain(999, "usd", "pt-BR"), plain(999, "eur", "en"), plain(999, "eur", "pt-BR")]).toEqual(["US$9.99", "US$ 9,99", "€9.99", "€ 9,99"]);
});

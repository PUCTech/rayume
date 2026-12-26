import { expect, test } from "vitest";
import { MONTHS, monthly, saved, total } from "./plans";

test("more months cost less each, more in total, and never a loss", () => {
  for (const plan of ["plus", "pro"] as const)
    for (const m of MONTHS.slice(1)) {
      expect(monthly(plan, m)).toBeLessThan(monthly(plan, m - 1));
      expect(total(plan, m)).toBeGreaterThan(total(plan, m - 1));
      expect(total(plan, m) + saved(plan, m)).toBe(monthly(plan, 1) * m);
    }
  expect([monthly("plus", 6), total("plus", 6), saved("plus", 6)]).toEqual([1990, 11940, 3000]);
  expect(total("free", 6)).toBe(0);
  // 1 and then 1 is 2 bought together; past 6, a month costs what it does at 6
  expect([total("plus", 1, 1), saved("plus", 1, 1), total("plus", 1, 6), total("pro", 2, 5)]).toEqual([2290, 200, 1990, 3990 * 7 - 4190 * 5]);
});

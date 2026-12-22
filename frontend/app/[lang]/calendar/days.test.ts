import { afterAll, beforeAll, expect, test } from "vitest";
import { addMonths, dayOf, isAhead, timeOf, toMoment, weeksOf } from "./days";

const zone = process.env.TZ;
beforeAll(() => void (process.env.TZ = "America/Sao_Paulo"));
afterAll(() => void (process.env.TZ = zone));

test("a month's weeks start on Sunday and cover it whole", () => {
  const feb = weeksOf("2026-02"); // starts on a Sunday and ends on a Saturday
  expect([feb.length, feb[0][0], feb.at(-1)!.at(-1)]).toEqual([4, "2026-02-01", "2026-02-28"]);
  const jan = weeksOf("2027-01");
  expect([jan.length, jan[0][0], jan.at(-1)!.at(-1)]).toEqual([6, "2026-12-27", "2027-02-06"]);
  expect([addMonths("2026-12", 1), addMonths("2026-01", -1)]).toEqual(["2027-01", "2025-12"]);
});

test("a moment falls on the person's own day; a day stays the day it is", () => {
  const late = { day: null, starts_at: "2027-01-02T01:30:00Z", minutes: null };
  expect([dayOf(late), timeOf(late)]).toEqual(["2027-01-01", "22:30"]);
  expect(toMoment("2027-01-01", "22:30")).toBe("2027-01-02T01:30:00.000Z");
  expect(dayOf({ day: "2027-01-02", starts_at: null, minutes: null })).toBe("2027-01-02");
});

test("an event is ahead until it ends", () => {
  const at = { day: null, starts_at: "2027-01-02T13:00:00Z", minutes: 30 };
  expect(isAhead(at, new Date("2027-01-02T13:29:00Z"))).toBe(true);
  expect(isAhead(at, new Date("2027-01-02T13:31:00Z"))).toBe(false);
  const whole = { day: "2027-01-01", starts_at: null, minutes: null };
  expect(isAhead(whole, new Date("2027-01-02T02:00:00Z"))).toBe(true); // still the 1st in São Paulo
  expect(isAhead(whole, new Date("2027-01-02T04:00:00Z"))).toBe(false);
});

import type { CalendarEvent } from "@/lib/api";

// Days are YYYY-MM-DD and months YYYY-MM, in the person's own time zone; the sums are done in UTC, where every day has 24 hours.

type When = Pick<CalendarEvent, "day" | "starts_at" | "minutes">;

export const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export const addMonths = (month: string, n: number) => {
  const d = new Date(`${month}-01T00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 7);
};

// a month's weeks from Sunday, filled up with the days around it
export function weeksOf(month: string): string[][] {
  const first = addDays(`${month}-01`, -new Date(`${month}-01T00:00Z`).getUTCDay());
  const end = `${addMonths(month, 1)}-01`;
  const weeks: string[][] = [];
  for (let day = first; day < end; day = addDays(day, 7)) weeks.push(Array.from({ length: 7 }, (_, i) => addDays(day, i)));
  return weeks;
}

// the day an event is on, where the person is
export const dayOf = (e: When) => e.day ?? new Date(e.starts_at!).toLocaleDateString("en-CA");

// what's typed in the form (local) and the moment it is
export const toMoment = (day: string, time: string) => new Date(`${day}T${time}`).toISOString();
export const timeOf = (e: When) => (e.starts_at ? new Date(e.starts_at).toTimeString().slice(0, 5) : "");

// not over yet: all of today for an all-day event, and an hour for a timed one that doesn't say how long it is
export const isAhead = (e: When, now = new Date()) => (e.starts_at ? Date.parse(e.starts_at) + (e.minutes ?? 60) * 60_000 > now.getTime() : e.day! >= now.toLocaleDateString("en-CA"));

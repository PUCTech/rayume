import type { Calendar, CalendarEvent } from "../../lib/api";
import type { Posting } from "./app/data";
import { addDays, dayOf } from "./calendar/days";

// What the bell shows: interviews tomorrow, any other date today, and jobs that went quiet. Worked out from what the
// site already loads, so a job that moved on or a follow-up that was dismissed leaves by itself. The emails go by the
// same rules (backend/src/backend/reminders.py).
export type News = { id: string; kind: CalendarEvent["kind"] | "quiet"; j: Posting; e?: CalendarEvent; at: number };

const FOLLOW_UP_DAYS = 7; // FOLLOW_UP_AFTER in the backend's routers/calendar.py

// `at` is when it came up: new until the bell is opened after that
export function newsOf(jobs: Posting[], { events, follow_ups }: Pick<Calendar, "events" | "follow_ups">, now = new Date()): News[] {
  const byId = new Map(jobs.map((j) => [j.id, j]));
  const today = now.toLocaleDateString("en-CA");
  const dates = events.flatMap((e): News[] => {
    const j = byId.get(e.job_posting_id);
    if (!j || dayOf(e) !== addDays(today, e.kind === "interview" ? 1 : 0)) return [];
    return [{ id: e.public_id, kind: e.kind, j, e, at: Math.max(new Date(`${today}T00:00`).getTime(), Date.parse(e.created_at)) }];
  });
  // the API counts the week in UTC
  const quiet = follow_ups.flatMap((id): News[] => {
    const j = byId.get(id);
    return j?.applied ? [{ id, kind: "quiet", j, at: Math.max(Date.parse(addDays(j.applied, FOLLOW_UP_DAYS)), Date.parse(j.saved)) }] : [];
  });
  return [...dates, ...quiet].sort((a, b) => b.at - a.at);
}

export const isNew = (n: News, seen: string | null) => !seen || n.at > Date.parse(seen);

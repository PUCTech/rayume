import type { CalendarEvent } from "../../../lib/api";
import type { Posting } from "../app/data";
import { isAhead } from "../calendar/days";
import { tailored } from "../jobs/sent";
import type { Saved } from "../resumes/data";

export type Todo = { kind: "event" | "send" | "follow" | "tailor"; id: string; j: Posting; e?: CalendarEvent; r?: Saved };
const kinds: Todo["kind"][] = ["event", "send", "follow", "tailor"];

export function todos(jobs: Posting[], list: Saved[], events: CalendarEvent[], quiet: string[], now = new Date()): Todo[] {
  const byId = new Map(jobs.map((j) => [j.id, j]));
  const make = (kind: Todo["kind"], j: Posting, e?: CalendarEvent): Todo => ({ kind, id: e?.public_id ?? j.id, j, e, r: tailored(list, j)[0] });
  const dates = events.filter((e) => isAhead(e, now)).flatMap((e) => (byId.has(e.job_posting_id) ? make("event", byId.get(e.job_posting_id)!, e) : []));
  const dated = new Set(dates.map((x) => x.j.id));
  const rest = jobs.filter((j) => !dated.has(j.id));
  const waiting = rest.filter((j) => !j.applied && (!j.stage || j.stage === "saved")).sort((a, b) => a.saved.localeCompare(b.saved));
  return [
    ...dates,
    ...waiting.filter((j) => tailored(list, j).length).map((j) => make("send", j)),
    ...rest.filter((j) => quiet.includes(j.id)).map((j) => make("follow", j)),
    ...waiting.filter((j) => !tailored(list, j).length).map((j) => make("tailor", j)),
  ];
}

export function few(all: Todo[], n: number): Todo[] {
  const kept = new Set<Todo>();
  const groups = kinds.map((k) => all.filter((x) => x.kind === k));
  for (let turn = 0; kept.size < Math.min(n, all.length); turn++) for (const g of groups) if (g[turn] && kept.size < n) kept.add(g[turn]);
  return all.filter((x) => kept.has(x));
}

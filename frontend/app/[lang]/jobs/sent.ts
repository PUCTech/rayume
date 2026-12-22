import type { Posting } from "../app/data";
import { master, type Saved } from "../resumes/data";

// a day as YYYY-MM-DD in the person's own time zone, n days from today
export const fromToday = (n = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString("en-CA");
};

// most recently edited first, the master last: a tailored resume is the likelier one to have been sent
export const byEdited = (a: Saved, b: Saved) => Number(a.id === master.id) - Number(b.id === master.id) || b.updated.localeCompare(a.updated);

// what to record as sent: a version, or without one the resume as it is now
export type Sent = { id: string; version?: number };
export const latest = (r?: Saved): Sent | undefined => r && { id: r.id };

// resumes tailored to a job, the one most likely sent first
export const tailored = (list: Saved[], j: Posting) => list.filter((r) => r.job === j.id).sort(byEdited);

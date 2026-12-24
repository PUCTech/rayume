import type { Captured } from "./capture";
import type { Lang } from "./i18n";
import type { Edit } from "../../frontend/app/[lang]/resumes/edits";

export * from "../../frontend/app/[lang]/resumes/edits";

// What the popup shows for one job (LinkedIn or any page with a JobPosting), kept in chrome.storage.local under `job:<linkedin id>` (else `job:<url>`). The service
// worker (background.ts) does the work and writes it; the popup only reads it and sends commands, so closing the
// popup mid-tailoring loses nothing.
export type Job = Omit<Captured, "html">;
export type Message = { from: "you" | "rayume"; text: string; edits?: Edit[] };
export type Phase = "idle" | "saving" | "saved" | "tailoring" | "ready" | "changing";
export type Entry = {
  user: string; // the account's public_id: another account on this browser never sees it
  job: Job;
  phase: Phase;
  step?: string; // what the worker is doing now, while saving / tailoring / changing
  startedAt?: number; // a phase older than STALE was cut off (the browser closed): the popup offers a retry
  error?: string;
  postingId?: string;
  resumeId?: string;
  version?: number;
  messages: Message[];
  applied?: string;
  stage?: Stage;
  sent?: number;
};
export type Stage = "saved" | "applied" | "interviewing" | "offer" | "rejected" | "withdrawn";
export type Fit = { score: number; stack?: boolean; level?: boolean; education?: boolean };
export type Next = { kind: "interview" | "send" | "follow" | "tailor"; id: string; title: string; company: string; logo: string | null; url: string; at?: string; day?: string };

export type Command =
  | { type: "session" }
  | { type: "sync"; key: string; job: Job }
  | { type: "next" }
  | { type: "applied"; key: string; on: boolean }
  | { type: "save"; key: string; job: Job }
  | { type: "tailor"; key: string; job: Job; template: string }
  | { type: "change"; key: string; message: string }
  | { type: "regenerate"; key: string }
  | { type: "undo"; key: string; message: number; edit: number; on: boolean }
  | { type: "pdf"; key: string }
  // the PDF was saved to disk (POST /events)
  | { type: "downloaded"; key: string }
  | { type: "logout" }
  // the popup's job: its fit score (null: none), from the same cache as the badges
  | { type: "score"; job: Job }
  // what that job asks for and which of it the resume shows (null: none), only while the popup or the panel is open on it
  | { type: "skills"; job: Job }
  // from the job sites' content script (page.ts): is this tab a job (and the pill wanted)? / the pill was clicked
  | { type: "page" }
  | { type: "open"; panel: boolean }
  // the open LinkedIn job's fit score, and every score this account has cached, for the job list's badges
  | { type: "fit" };
// the worker's answer to "page": the pill's words and mark, and where its click opens Rayume; null for no pill
export type PageReply = { label: string; panel: boolean; mark: string } | null;
// the worker's answer to "fit": the open job's score (null: none), the cached scores by LinkedIn job id, and the
// badges' accessible name ("Fit with your resume"); null when signed out or the pill is off
export type FitReply = { score: number | null; scores: Record<string, number>; name: string } | null;
// preferences come from Settings → Extension on the site (users.preferences)
export type Preferences = { template: string; tailor_action: "ask" | "tailor" | "save"; page_button: boolean; side_panel: boolean };
export type Me = { public_id: string; name: string; email: string; picture_url: string | null; language: Lang; preferences: Preferences };
export type Session = { signedIn: boolean; hasExperience?: boolean; me?: Me };

export const STALE = 3 * 60_000;
export const API = import.meta.env.VITE_API_URL ?? "https://api.rayume.com";
export const SITE = import.meta.env.VITE_SITE_URL ?? "https://rayume.com";
export const REPO = "https://github.com/PUCTech/rayume";
export const keyFor = (job: Job) => `job:${job.url.match(/linkedin\.com\/jobs\/view\/(\d+)/)?.[1] ?? job.url}`;

export const send = <T,>(command: Command): Promise<T> => chrome.runtime.sendMessage(command);

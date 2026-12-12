import type { Captured } from "./capture";

// What the popup shows for one LinkedIn job, kept in chrome.storage.local under `job:<linkedin id>`. The service
// worker (background.ts) does the work and writes it; the popup only reads it and sends commands, so closing the
// popup mid-tailoring loses nothing.
export type Job = Omit<Captured, "html">;
export type Message = { from: "you" | "rayume"; text: string };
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
};

export type Command =
  | { type: "session" }
  | { type: "save"; key: string; job: Job }
  | { type: "tailor"; key: string; job: Job }
  | { type: "change"; key: string; message: string }
  | { type: "regenerate"; key: string }
  | { type: "pdf"; key: string }
  | { type: "logout" };
export type Me = { public_id: string; name: string; email: string; picture_url: string | null };
export type Session = { signedIn: boolean; hasExperience?: boolean; me?: Me };

export const STALE = 3 * 60_000;
export const API = import.meta.env.VITE_API_URL ?? "https://api.rayume.com";
export const SITE = import.meta.env.VITE_SITE_URL ?? "https://rayume.com";
export const keyFor = (job: Job) => `job:${job.url.match(/\/jobs\/view\/(\d+)/)?.[1]}`;

export const send = <T,>(command: Command): Promise<T> => chrome.runtime.sendMessage(command);

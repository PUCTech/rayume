import type { InterviewPrep, JobNews, JobStage } from "@/lib/api";

// The signed-in pages' shapes for the API's Experience and JobPosting (docs/backend/api.md).

export type Bullet = { id: string; text: string };
export type Entry = {
  id: string;
  type: "professional" | "project" | "education" | "certification" | "volunteering";
  title: string;
  organization: string;
  start: string; // YYYY-MM, like the API
  end: string | null; // null means current
  location?: string;
  stack?: string;
  note?: string;
  bullets: Bullet[];
  hard_skills: string[];
  soft_skills: string[];
  section?: string | null;
};

// saved is created_at. applied (a day, YYYY-MM-DD) and sent (the version of the resume that went with it) are the
// user's own record of applying: the API's applied_on and sent_resume (a public id and version there).
export type JobFit = NonNullable<import("@/lib/api").JobPosting["fit"]>;
export type Posting = {
  id: string;
  title: string;
  company: string;
  url?: string;
  description: string;
  keywords: string[];
  missing: string[];
  logo?: string;
  fit?: JobFit; // the API's fit score
  saved: string;
  applied?: string;
  // where it stands, and the day it got there
  stage?: JobStage;
  stageOn?: string;
  sent?: { id: string; version: number; title: string };
  // the user's own notes on the job (GET /job-postings/{id} carries them)
  notes?: string;
  prep?: InterviewPrep;
  news?: JobNews[];
};

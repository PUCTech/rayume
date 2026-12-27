// The browser's side of docs/backend/api.md: the Master Resume entries.
import { authed } from "./auth";
import type { Lang } from "./i18n";

export const kinds = ["professional", "education", "project", "certification", "volunteering"] as const;
export type Kind = (typeof kinds)[number];

// as the AI writes it and a PATCH replaces it whole; start and end are YYYY-MM, end null while it's current.
// Bullets may carry <b>, <i> and <u>; everything else is plain text (the backend escapes it for LaTeX).
export type ExperienceData = {
  title: string;
  organization: string | null;
  start: string | null;
  end: string | null;
  location: string | null;
  bullets: string[];
  hard_skills: string[];
  soft_skills: string[];
  section?: string | null; // the heading it prints under, when not its type's own (Hackathons, Awards)
  url?: string | null; // a certification's verification page, linked from its name
  code?: string | null; // its exam's code, CLF-C02, which the API fills for the ones it knows
};

// a bullet where only its words show
export const plain = (s: string) => s.replace(/<\/?[biu]>/g, "");

export type Experience = {
  public_id: string;
  type: Kind;
  raw_text: string;
  data: ExperienceData;
  position: number;
  created_at: string;
  updated_at: string;
};

// ExperienceData's caps in the backend (schemas.py); past them the API answers 422
export const caps = { raw: 5000, title: 200, organization: 200, location: 100, bullets: 8, bullet: 300, skills: 30, skill: 40, section: 40, url: 500, code: 20 };

const one = (id: string) => `/experiences/${encodeURIComponent(id)}`;

export const listExperiences = () => authed<Experience[]>("GET", "/experiences");
// data (the fields filled in) is saved as is, with no AI call. raw_text alone is structured by the AI first:
// 429 past the minute's quota, 502 when it fails (nothing saved)
export const createExperience = (type: Kind, body: { data: ExperienceData; raw_text?: string } | { raw_text: string }) => authed<Experience>("POST", "/experiences", { type, ...body });
export const updateExperience = (id: string, changes: Partial<Pick<Experience, "type" | "raw_text" | "data">>) => authed<Experience>("PATCH", one(id), changes);
export const refineExperience = (id: string) => authed<Experience>("POST", `${one(id)}/refine`);
export const deleteExperience = (id: string) => authed<void>("DELETE", one(id));
// every id the user has, once each, in the new order
export const reorderExperiences = (ids: string[]) => authed<Experience[]>("PUT", "/experiences/order", { ids });
// One AI call over a whole CV's text (max 20,000): entries saved after the existing ones, and the empty profile
// fields it could fill. 429 past the minute's quota, 502 when it fails (nothing saved)
// language: write the entries in it, translating the CV (onboarding's "write it in Portuguese"); absent, the CV's own
export const importCv = (text: string, language?: string) =>
  authed<{ experiences: Experience[]; profile: string[] }>("POST", "/experiences/import", language ? { text, language } : { text });

// Someone's public repositories, written as project entries. Saves nothing: each one wanted goes to createExperience.
// The other lists are repository names that aren't proposed, and why
export type GitHubRead = {
  username: string;
  proposals: { repository: string; url: string; raw_text: string; data: ExperienceData }[];
  known: string[];
  skipped: string[];
  bare: string[];
  unread: string[];
};
export const readGitHub = (username: string, repository?: string) => authed<GitHubRead>("POST", "/experiences/github", repository ? { username, repository } : { username });

// The Master Resume's words in one language (docs/backend/api.md): the user's own where they wrote in
// it, else a translation they can correct. data is null until it's translated, and again once its original changes.
export type EntryWords = Pick<ExperienceData, "title" | "location" | "bullets" | "hard_skills" | "soft_skills" | "section">;
export type ProfileWords = { profession: string | null; summary: string | null };
type Words<T> = { data: T | null; original: boolean; edited: boolean; stale: boolean };
export type MasterTexts = { language: Lang; written_in: string; profile: Words<ProfileWords>; experiences: (Words<EntryWords> & { experience_id: string })[] };

const texts = (lang: Lang) => `/master-texts/${lang}`;
export const masterTexts = (lang: Lang) => authed<MasterTexts>("GET", texts(lang));
// one AI call for what isn't translated yet; redo names one to translate again over the user's correction
export const translateMaster = (lang: Lang, redo?: string) => authed<MasterTexts>("POST", texts(lang), redo ? { redo } : {});
export const correctWords = (lang: Lang, id: string, words: EntryWords) => authed<MasterTexts>("PUT", `${texts(lang)}/experiences/${encodeURIComponent(id)}`, words);
export const correctProfile = (lang: Lang, words: ProfileWords) => authed<MasterTexts>("PUT", `${texts(lang)}/profile`, words);

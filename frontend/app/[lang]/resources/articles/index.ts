import type { Article } from "../content";
import type { Lang } from "@/lib/i18n";
import { article as resumeGuide } from "./resume-guide";
import { article as githubProfile } from "./github-profile";
import { article as atsChecklist } from "./ats-checklist";
import { article as applications } from "./applications";
import { article as interviewPrep } from "./interview-prep";
import { article as firstOffer } from "./first-offer";
import { article as resumeGuidePt } from "./pt-BR/resume-guide";
import { article as githubProfilePt } from "./pt-BR/github-profile";
import { article as atsChecklistPt } from "./pt-BR/ats-checklist";
import { article as applicationsPt } from "./pt-BR/applications";
import { article as interviewPrepPt } from "./pt-BR/interview-prep";
import { article as firstOfferPt } from "./pt-BR/first-offer";

// the guides, in the order a job hunt needs them, in each language (same slugs); each is served at /resources/{slug}
export const guides: Record<Lang, Article[]> = {
  en: [resumeGuide, githubProfile, atsChecklist, applications, interviewPrep, firstOffer],
  "pt-BR": [resumeGuidePt, githubProfilePt, atsChecklistPt, applicationsPt, interviewPrepPt, firstOfferPt],
};

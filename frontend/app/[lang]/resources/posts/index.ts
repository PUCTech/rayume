import type { Article } from "../content";
import type { Lang } from "@/lib/i18n";
import { post as tools } from "./resume-tailoring-tools";
import { post as englishResume } from "./english-resume-brazilian-applicants";
import { post as verbs } from "./resume-verbs";
import { post as whyLatex } from "./why-we-write-resumes-in-latex";
import { post as juniorMistakes } from "./junior-resume-mistakes";
import { post as tailoring } from "./what-tailoring-should-change";
import { post as firstResume } from "./first-resume-no-experience";
import { post as toolsPt } from "./pt-BR/resume-tailoring-tools";
import { post as englishResumePt } from "./pt-BR/english-resume-brazilian-applicants";
import { post as verbsPt } from "./pt-BR/resume-verbs";
import { post as whyLatexPt } from "./pt-BR/why-we-write-resumes-in-latex";
import { post as juniorMistakesPt } from "./pt-BR/junior-resume-mistakes";
import { post as tailoringPt } from "./pt-BR/what-tailoring-should-change";
import { post as firstResumePt } from "./pt-BR/first-resume-no-experience";

// the blog's posts, newest first, in each language (same slugs); each is served at /resources/blog/{slug}
export const posts: Record<Lang, Article[]> = {
  en: [tools, englishResume, verbs, whyLatex, juniorMistakes, tailoring, firstResume],
  "pt-BR": [toolsPt, englishResumePt, verbsPt, whyLatexPt, juniorMistakesPt, tailoringPt, firstResumePt],
};

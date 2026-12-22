import type { Skill } from "../../../lib/api";
import { says } from "../../../lib/utils";

export type Gap = { id: string; skill: string; jobs: number };

// What Rayume asks about: the tools and practices more than one job wants that the Master Resume was checked for and
// doesn't show, the most wanted first (the API's order). Never checked is unknown, not missing. The experience saying
// it under either name counts too, so adding a line settles it at once, without a new check.
export const gaps = (skills: Skill[], experience: string, lang: keyof Skill["names"]): Gap[] =>
  skills
    .filter((s) => (s.kind === "tool" || s.kind === "practice") && s.status === "missing" && !s.hidden && s.jobs > 1)
    .filter((s) => !Object.values(s.names).some((name) => says(experience, name)))
    .map((s) => ({ id: s.public_id, skill: s.names[lang], jobs: s.jobs }));

import type { Experience } from "@/lib/experiences";
import { sameLink } from "../profile/links";

type Project = Pick<Experience, "raw_text" | "data">;
// "Fila do Bandejão: a live queue" on a CV is "fila-do-bandejao" on GitHub
const name = (e: Project) =>
  e.data.title.split(/\s[–—|-]\s|[:(|]/)[0].normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
export const repoOf = (e: Project) => e.raw_text.match(/^https:\/\/github\.com\/\S+/)?.[0];
const link = (e: Project) => e.data.url || repoOf(e);

// whether two entries are one project, from a CV and from GitHub: the API can only tell for what's saved when it reads
export const sameProject = (a: Project, b: Project) => {
  const [x, y] = [link(a), link(b)];
  return (!!name(a) && name(a) === name(b)) || (!!x && !!y && sameLink(x, y));
};

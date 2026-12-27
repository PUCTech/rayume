import type { Link } from "@/lib/auth";
import type { ExperienceType, ResumeContent, ResumeEntry, SkillGroup } from "@/lib/api";
import type { Entry } from "../app/data";
import { dates, esc, fromTex, linkKey, month as monthOf, outline, projectBullets, tidy, toTex, undates, wordsFor, monthLists, type Doc, type Field, type Group, type ResumeLang } from "./tex";
import { says } from "../../../lib/utils";

// A resume as the API keeps it (ResumeContent) and as the editor works on it. The editor's machinery (tex.ts)
// lays edits over a fixed LaTeX body; here that body is written from the content (the same lines the backend's
// build_body writes, backend/src/backend/latex.py), the editor edits it for as long as it's open, and fold
// reads the content back out of the body and the edits. So a save is always fold(base, doc): the content the
// editor opened with plus everything done since, and undo stays a step through the edits.
// Every section heading is written, even an empty one: the PDF leaves it out (tex.ts's sourceOf), and the form
// keeps it so an entry can be added there.

const sections: [ExperienceType, string][] = [
  ["professional", "Experience"],
  ["project", "Projects"],
  ["education", "Education"],
  ["certification", "Certifications"],
  ["volunteering", "Volunteering"],
];
// as latex.py's sections: a resume for an internship opens with Education
export const sectionsOf = (c: ResumeContent) => (c.education_first ? [...sections].sort(([a], [b]) => +(b === "education") - +(a === "education")) : sections);
// The sections a resume prints, each with its entries and their index in content.entries (latex.py's grouped). One with
// a name of its own has no type: they come after Projects, in the order they first appear.
export function groupsOf(c: ResumeContent) {
  const all = c.entries.map((e, i) => ({ e, i }));
  const named = new Map<string, { title: string; type?: ExperienceType; list: typeof all }>();
  for (const x of all) {
    const name = x.e.section;
    if (!name) continue;
    const key = name.toLowerCase();
    if (!named.has(key)) named.set(key, { title: name, list: [] });
    named.get(key)!.list.push(x);
  }
  return sectionsOf(c).flatMap(([type, title]): { title: string; type?: ExperienceType; list: typeof all }[] => [
    { title, type, list: all.filter((x) => x.e.type === type && !x.e.section) },
    ...(type === "project" ? named.values() : []),
  ]);
}
// how an entry's lines are written: under a name of its own, a project (an award, a talk) says who and when instead of its stack
type Shape = ExperienceType | "award";
const shape = (e: ResumeEntry): Shape => (e.section && e.type === "project" ? "award" : e.type);
const t = toTex;
const month = (ym: string | null, lang?: ResumeLang) => (ym ? monthOf(ym, lang) : "");
const datesOf = (e: { start: string | null; end: string | null }, lang?: ResumeLang) => (e.start ? dates(e.start, e.end, lang) : "");

// A bullet as the editor keeps it: its own "&" and "<" spelled &amp; and &lt; (tex.ts's mark), its bold and
// italic tags kept. The API keeps them bare: the backend's escaper reads its text as is.
const markup = (s: string) => s.replace(/&/g, "&amp;").replace(/<(?!\/?[biu]>)/g, "&lt;");
const unmark = (s: string) => s.replace(/&(amp|lt);/g, (_, e) => (e === "amp" ? "&" : "<"));

// the entries in the order the body writes them, each with its index in content.entries
const ordered = (c: ResumeContent) => groupsOf(c).flatMap((g) => g.list);
const bulletId = (i: number, j: number) => `b${i}-${j}`;
const hardSkills = (c: ResumeContent) => [...new Set(c.entries.flatMap((e) => e.hard_skills))];
// the Technical Skills lines, as latex.py's skill_groups: the resume's own groups, else one line of every entry's
// hard skills. Soft skills are never listed: a resume shows them in its bullets.
const skillGroups = (c: ResumeContent): [string, string[]][] =>
  c.skills?.length ? c.skills.map((g) => [g.label, g.items]) : hardSkills(c).length ? [[wordsFor(c.language ?? "en").skills, hardSkills(c)]] : [];

// The Master's Technical Skills lines: the groups their CV had, less what they no longer know, and on a line of
// its own what the page says nowhere else (a project prints its stack). No groups (undefined): every entry's, as skillGroups does.
export function masterSkills(groups: SkillGroup[], entries: ResumeEntry[], skills: string[], lang: ResumeLang): SkillGroup[] | undefined {
  const known = [...entries.flatMap((e) => e.hard_skills), ...skills];
  const lines = groups.map((g) => ({ ...g, items: g.items.filter((s) => known.includes(s)) })).filter((g) => g.items.length);
  if (!lines.length) return undefined;
  const printed = [...lines.flatMap((g) => g.items), ...entries.flatMap((e) => (e.type === "project" ? e.hard_skills : []))].join("\n");
  const rest = [...new Set(known)].filter((s) => !says(printed, s));
  if (!rest.length) return lines;
  const label = wordsFor(lang).skills;
  const last = lines.find((g) => g.label === label) ?? (lines.length === 8 ? lines[7] : undefined);
  if (last) last.items = [...last.items, ...rest].slice(0, 20);
  else lines.push({ label, items: rest.slice(0, 20) });
  return lines;
}

const bulletLines = (b: string[]) => (b.length ? ["\\begin{itemize}", ...b.map((x) => `\\item ${t(x)}`), "\\end{itemize}"] : [""]);
// the dates at the line's right edge; when the line has no room left for them, whole on a line of their own
const atRight = (when: string) => (when ? `\\hfill\\allowbreak\\hspace*{\\fill}\\mbox{${t(when)}}` : "");
const role = (e: ResumeEntry, lang?: ResumeLang) => `\\role{${t(e.organization ?? "")}}{${t(e.location ?? "")}}{${t(e.title)}}{${t(datesOf(e, lang))}}`;
// a certification's name with its exam's code (latex.py's certified), and the two read back from it
const certified = ({ title, code }: ResumeEntry) => (!code ? title : title.endsWith(")") ? `${title.slice(0, -1)}, ${code})` : `${title} (${code})`);
const uncertified = (v: string, e: ResumeEntry) =>
  !e.code ? { title: v } : v.endsWith(` (${e.code})`) ? { title: v.slice(0, -e.code.length - 3) } : v.endsWith(`, ${e.code})`) ? { title: `${v.slice(0, -e.code.length - 3)})` } : { title: v, code: null };
// a title with a page of its own (a certification's verification) is underlined, as the header's links are, and withDoc links it
const linked = (e: ResumeEntry) => (e.url ? `\\underline{${t(certified(e))}}` : t(certified(e)));
const heads: Record<Shape, (e: ResumeEntry, lang?: ResumeLang) => string> = {
  professional: role,
  volunteering: role,
  project: (e) => `\\textbf{${t(e.title)}}${e.hard_skills.length ? ` $\\bullet$ ${t(e.hard_skills.join(", "))}` : ""}`,
  education: role,
  award: (e, lang) => `\\textbf{${t(e.title)}}${e.organization ? ` -- ${t(e.organization)}` : ""}${atRight(datesOf(e, lang))}`,
  certification: (e, lang) => `\\textbf{${linked(e)}}${e.organization ? ` -- ${t(e.organization)}` : ""}${atRight(month(e.start, lang))}`,
};

// The body.tex the classic and modern templates \input. Header links are plain underlined texts: their URLs go
// in the document's links (startDoc), as the editor keeps a link's address, so the page can change them.
// empty: keep the titles of sections with nothing in them, which the editor writes under.
export function buildBody(c: ResumeContent, empty = true): string {
  const p = c.profile;
  const items = [...(p.address ? [t(p.address)] : []), `\\underline{${esc(p.email)}}`, ...(p.phone ? [`\\underline{${esc(p.phone)}}`] : []), ...p.links.map((l) => `\\underline{${t(l.label)}}`)];
  const lines = [`\\resheader{${t(p.name)}}{${items.join(" $\\bullet$\n")}}`];
  if (p.summary) lines.push("\\ressection{Summary}", `\\par ${t(p.summary)}`);
  for (const { title, type, list: own } of groupsOf(c)) {
    if ((type === "volunteering" || !empty) && !own.length) continue;
    lines.push(`\\ressection{${t(title)}}`);
    for (const { e } of own) lines.push(heads[shape(e)](e, c.language ?? undefined), ...bulletLines(type === "certification" ? [] : e.bullets), "\\vspace{3pt}");
  }
  const skills = skillGroups(c);
  if (empty || skills.length) lines.push("\\ressection{Technical Skills}");
  for (const [label, items] of skills) lines.push(`\\textbf{${t(label)}:} ${t(items.join(", "))}\\\\`);
  return lines.join("\n") + "\n";
}

// The entries as the editor's page and form find them (the overlay's regions, the bullets by id), in body order.
export const entriesOf = (c: ResumeContent): Entry[] =>
  ordered(c).map(({ e, i }) => ({
    id: `e${i}`,
    type: e.type,
    title: e.type === "certification" ? certified(e) : e.title,
    organization: e.organization ?? "",
    start: e.start ?? "",
    end: e.end,
    location: e.location ?? undefined,
    stack: e.hard_skills.join(", ") || undefined,
    bullets: e.bullets.map((text, j) => ({ id: bulletId(i, j), text: markup(text) })),
    hard_skills: e.hard_skills,
    soft_skills: e.soft_skills,
    section: e.section,
  }));

// The document a resume opens with: no edits, its header links' addresses in place, the email's as mailto.
export const startDoc = (c: ResumeContent): Doc => ({
  bullets: {},
  runs: {},
  added: [],
  projects: [],
  links: Object.fromEntries([[linkKey(c.profile.email), `mailto:${c.profile.email}`], ...c.entries.flatMap((e) => (e.type === "certification" && e.url ? [[linkKey(certified(e)), e.url]] : [])), ...c.profile.links.map((l) => [linkKey(l.label), l.url])]),
  // the saved font, size and margins; the toolbar's "" (the template's own) is the API's null
  setup: Object.fromEntries(Object.entries(c.setup ?? {}).filter(([, v]) => v)),
  lang: c.language ?? undefined,
});

// "March 2025", "2025", "March 2025 – Present", "2022 – 2026": the start and end a typed date says, or null
function loose(s: string): { start: string | null; end: string | null } | null {
  const d = undates(s);
  if (d) return d;
  const one = (x: string) => {
    const [a, b] = x.trim().split(/\s+/);
    const named = (list: string[]) => list.findIndex((m) => !!b && m.toLowerCase().startsWith(a.toLowerCase().slice(0, 3)));
    const i = Math.max(...monthLists.map(named));
    const year = (b ?? a).match(/^\d{4}$/)?.[0];
    // a year alone stays a year: the resume prints "2022", not a month the user never gave
    return year ? (i >= 0 ? `${year}-${String(i + 1).padStart(2, "0")}` : year) : null;
  };
  const [a, b] = s.split(/\s*[–-]+\s*/);
  const start = a ? one(a) : null;
  if (!start) return null;
  if (b === undefined) return { start, end: start };
  return { start, end: /present|now|current|atual|hoje/i.test(b) ? null : (one(b) ?? start) };
}
const split = (s: string) => [...new Set(s.split(",").map((x) => x.trim()).filter(Boolean))];

const fieldsOf: Record<Shape, (e: ResumeEntry) => [string, string][]> = {
  professional: (e) => [["organization", e.organization ?? ""], ["location", e.location ?? ""], ["title", e.title], ["dates", datesOf(e)]],
  volunteering: (e) => fieldsOf.professional(e),
  project: (e) => [["title", e.title], ["stack", e.hard_skills.join(", ")]],
  education: (e) => fieldsOf.professional(e),
  award: (e) => [["title", e.title], ["organization", e.organization ?? ""], ["dates", datesOf(e)]],
  certification: (e) => [["title", certified(e)], ["organization", e.organization ?? ""], ["date", month(e.start)]],
};
// an entry with its texts as the page now has them: the form's fields in the order the body writes them,
// the empty ones left out (outline skips them too); a text that doesn't read back leaves its field as it was
// under: it's printed under the employer of the entry before it, whose name it takes (tex.ts's underOne)
function written(e: ResumeEntry, fields: string[], under?: ResumeEntry): ResumeEntry {
  if (under) return { ...written({ ...e, organization: null, location: null }, fields), organization: under.organization, location: e.location && under.location };
  const names = fieldsOf[shape(e)](e).filter(([, v]) => fromTex(t(v)));
  if (names.length !== fields.length) return e;
  const next = { ...e };
  names.forEach(([name], k) => {
    // " -- School" reads back with its dash
    const v = fields[k].replace(/^[–-]\s*/, "");
    if (name === "dates" || name === "date") {
      const d = loose(v);
      if (d) Object.assign(next, name === "date" ? { start: d.start, end: null } : d);
    } else if (name === "stack") next.hard_skills = split(v);
    else if (name === "title") Object.assign(next, !v ? {} : shape(e) === "certification" ? uncertified(v, e) : { title: v });
    else (next as Record<string, unknown>)[name] = v || null;
  });
  return next;
}

const empty = (type: ExperienceType, title: string): ResumeEntry => ({ type, title, organization: null, start: null, end: null, location: null, bullets: [], hard_skills: [], soft_skills: [] });

// The content the page shows now: base (what the editor opened) with every edit in doc read back out of
// outline (tex.ts), entry by entry. keys names each entry the same way across saves: "e<n>" for base.entries[n],
// the document's own id for one added since, so the master can tell which experience changed and never adds
// one twice. Sections come out in body order.
export type Folded = { content: ResumeContent; keys: string[] };
export function fold(base: ResumeContent, body: string, doc: Doc): Folded {
  const list = entriesOf(base);
  const originals = list.flatMap((e) => e.bullets);
  const out = outline(body, doc, originals);
  const run = (f: Field) => {
    const k = Object.keys(doc.runs).find((x) => x.toLowerCase() === f.key.toLowerCase());
    return tidy(k ? doc.runs[k] : f.was);
  };
  const text = (id: string) => doc.added.find((a) => a.id === id)?.text ?? doc.bullets[id] ?? [...originals, ...projectBullets(doc)].find((b) => b.id === id)?.text ?? "";
  // a bullet and the ones added after it, as the page sets them (the latest added sits closest)
  const chain = (id: string): string[] => [
    ...(text(id) ? [text(id)] : []),
    ...doc.added
      .filter((a) => a.after === id)
      .reverse()
      .flatMap((a) => chain(a.id)),
  ];
  const withBullets = (e: ResumeEntry, ids: string[]) => ({ ...e, bullets: ids.flatMap(chain).map((b) => unmark(tidy(b))).filter(Boolean) });

  const groups = groupsOf(base);
  const entries: ResumeEntry[] = [];
  const keys: string[] = [];
  // the entry before, when g has its title and dates only though it has an employer
  const above = (g: Group, org?: string | null) => (org && ["Title", "Degree"].includes(g.fields[0]?.hint ?? "") ? entries.at(-1) : undefined);
  const push = (e: ResumeEntry, key: string) => (entries.push(e), keys.push(key));
  // an entry of the base, by its place in its section: its fields and its bullets as the page has them
  const own = (section: (typeof groups)[number], n: number, g: Group) => {
    const at = section.list[n];
    if (!at) return;
    const e = written(at.e, g.fields.map(run), above(g, at.e.organization));
    const link = e.type === "certification" && g.fields[0]?.link ? { url: doc.links?.[g.fields[0].was] || null } : {};
    push(withBullets({ ...e, ...link }, at.e.bullets.map((_, j) => bulletId(at.i, j))), `e${at.i}`);
  };
  const ids = (id: string, n: number) => Array.from({ length: n }, (_, k) => `${id}-${k}`);

  let skillsShown: { label: string; items: string[] }[] | null = null;
  let about: string | null = null;
  for (const s of out) {
    const section = groups.find((g) => fromTex(t(g.title)) === s.title);
    if (s.title === "Contact") continue;
    if (s.title === "Summary") {
      about = s.groups.flatMap((g) => g.fields.map(run)).join(" ") || null;
      continue;
    }
    if (s.title === "Technical Skills") {
      skillsShown = s.groups.map((g) => {
        const [label, values] = g.fields.length > 1 ? [run(g.fields[0]), run(g.fields.at(-1)!)] : ["", run(g.fields[0] ?? { key: "", was: "" })];
        return { label: label.replace(/:$/, "").trim(), items: split(values) };
      });
      continue;
    }
    if (!section) continue;
    s.groups.forEach((g, k) => {
      const id = g.job ?? g.entry;
      const job = doc.jobs?.find((j) => j.id === id);
      const project = doc.projects?.find((p) => p.id === id);
      const line = doc.lines?.find((l) => l.id === id);
      if (job) {
        const e = { ...empty("professional", job.title), organization: job.organization || null, location: job.location || null, start: job.start, end: job.end };
        return push(withBullets(written(e, g.fields.map(run), above(g, job.organization)), ids(job.id, job.bullets.length)), job.id);
      }
      if (project) {
        const e = { ...empty("project", project.title), hard_skills: split(project.stack ?? "") };
        return push(withBullets(written(e, g.fields.map(run)), ids(project.id, project.bullets.length)), project.id);
      }
      if (line) {
        const at = (hint: string, k: number) => (section.type === "education" ? g.fields.find((f) => f.hint === hint) : g.fields[k]);
        const [title, organization, when] = [at("Degree", 0), at("School", 1), at("Dates", 2)].map((f) => f && run(f));
        const school = above(g, line.fields[1]);
        const d = loose(when ?? "");
        return push({ ...empty(section.type!, (title ?? "").replace(/^[–-]\s*/, "") || "Untitled"), organization: school?.organization ?? (organization?.replace(/^[–-]\s*/, "") || null), start: d?.start ?? null, end: section.type === "certification" ? null : (d?.end ?? null) }, line.id);
      }
      // the body's own: Experience's are "exp-<n>", the others "<section>/<n>"
      const n = id?.startsWith("exp-") ? Number(id.slice(4)) : id?.includes("/") ? Number(id.slice(id.lastIndexOf("/") + 1)) : k;
      own(section, n, g);
    });
  }

  // A resume with its own skills groups keeps them as the page has them now. Without (the Master), the line is
  // every entry's hard skills together: a skill taken off it leaves every entry, one added goes to the first
  // entry. Untouched, entries keep their own.
  let skills = base.skills;
  if (skillsShown && base.skills?.length) {
    skills = skillsShown.filter((g) => g.label && g.items.length).slice(0, 8).map((g) => ({ label: g.label.slice(0, 40), items: g.items.slice(0, 20) }));
  } else if (skillsShown) {
    const was = hardSkills(base);
    const now = skillsShown.flatMap((g) => g.items);
    const gone = was.filter((x) => !now.includes(x));
    const extra = now.filter((x) => !was.includes(x) && !entries.some((e) => e.hard_skills.includes(x)));
    if (gone.length) entries.forEach((e, i) => (entries[i] = { ...e, hard_skills: e.hard_skills.filter((x) => !gone.includes(x)) }));
    if (extra.length && entries[0]) entries[0] = { ...entries[0], hard_skills: [...entries[0].hard_skills, ...extra].slice(0, 30) };
  }

  // what the tailoring did goes along, spaced as the lines above are, or its lines wouldn't be found among them (edits.ts)
  // the setup is saved with the version; LaTeX written by hand (base.tex) isn't: the page is the template's again
  const setup = { font: doc.setup?.font || null, size: doc.setup?.size || null, margin: doc.setup?.margin || null };
  return { content: { profile: { ...profileOf(base, out[0]?.groups[0]?.fields ?? [], run, doc), summary: about }, entries, ...(skills?.length ? { skills } : {}), ...(base.education_first ? { education_first: true } : {}), setup, ...(base.language ? { language: base.language } : {}), ...(base.rewrites?.length ? { rewrites: base.rewrites.map((r) => ({ ...r, now: r.now.map(tidy), was: r.was.map(tidy) })) } : {}), ...(base.left_out?.length ? { left_out: base.left_out.map((e) => ({ ...e, bullets: e.bullets.map(tidy) })) } : {}) }, keys };
}

// The header: the name, then the city, then the underlined texts (the email, the phone and the links, each
// with the address the document keeps for it).
function profileOf(base: ResumeContent, fields: Field[], run: (f: Field) => string, doc: Doc) {
  const p = base.profile;
  const next = { ...p, address: null as string | null, phone: null as string | null, links: [] as Link[] };
  let seenLink = false;
  fields.forEach((f, k) => {
    const v = run(f);
    if (k === 0) return void (next.name = v || p.name);
    if (f.link) {
      seenLink = true;
      if (f.was === linkKey(p.email)) next.email = v || p.email;
      else if (p.phone && f.was === linkKey(p.phone)) next.phone = v || null;
      else {
        const url = doc.links?.[f.was] ?? doc.links?.[linkKey(f.was)];
        if (v && url) next.links.push({ label: v.slice(0, 40), url });
      }
    } else if (!seenLink) next.address = v || null;
  });
  return next;
}

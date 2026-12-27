import { describe, expect, it } from "vitest";
import type { ResumeContent } from "@/lib/api";
import { buildBody, entriesOf, fold, masterSkills, startDoc } from "./model";
import { dates, outline, styled, undates, withDoc, withJob, withLine, withLink, withoutEntry, withoutJob, withProject, type Doc } from "./tex";

const base: ResumeContent = {
  profile: {
    name: "Ana Souza",
    profession: "Backend Developer",
    summary: "Backend developer who likes queues & caches.",
    email: "ana_s@example.com",
    phone: "+55 11 99999-0000",
    address: "São Paulo, BR",
    links: [{ label: "GitHub", url: "https://github.com/ana" }],
  },
  entries: [
    { type: "professional", title: "Backend Developer", organization: "Acme", start: "2024-03", end: null, location: "São Paulo, BR", bullets: ["Cut p95 latency by 50% with <b>Redis</b> & caching", "Owned the billing API"], hard_skills: ["Python", "Redis"], soft_skills: ["Mentoring"] },
    { type: "professional", title: "Intern", organization: "Beta", start: "2023-01", end: "2023-12", location: null, bullets: ["Built dashboards in React for the sales team"], hard_skills: ["React"], soft_skills: [] },
    { type: "project", title: "pix-kit", organization: null, start: null, end: null, location: null, bullets: ["Published an npm library for Pix QR codes"], hard_skills: ["TypeScript"], soft_skills: [] },
    { type: "education", title: "B.S. in Computer Science", organization: "PUC-SP", start: "2022-02", end: "2026-12", location: null, bullets: [], hard_skills: [], soft_skills: [] },
    { type: "certification", title: "AWS Cloud Practitioner", organization: "Amazon", start: "2025-05", end: null, location: null, bullets: [], hard_skills: [], soft_skills: [] },
  ],
};
const body = buildBody(base);
const bullets = entriesOf(base).flatMap((e) => e.bullets);
const doc0 = startDoc(base);
const fields = (d: Doc = doc0) => outline(body, d, bullets);
const read = (d: Doc) => fold(base, body, d);

describe("fold", () => {
  it("gives the content back when nothing changed", () => {
    const { content, keys } = read(doc0);
    expect(content).toEqual({ ...base, setup: { font: null, size: null, margin: null } });
    expect(keys).toEqual(["e0", "e1", "e2", "e3", "e4"]);
  });

  it("reads an edited text back into its field", () => {
    const title = fields().find((s) => s.title === "Experience")!.groups[0].fields.find((f) => f.was === "Backend Developer")!;
    const { content } = read({ ...doc0, runs: { [title.key]: "Senior Backend Developer" } });
    expect(content.entries[0].title).toBe("Senior Backend Developer");
    expect(content.entries[1]).toEqual(base.entries[1]);
  });

  it("reads an edit to a dated school or certification", () => {
    const school = fields().find((s) => s.title === "Education")!.groups[0].fields;
    expect(school.map((f) => f.was)).toEqual(["PUC-SP", "B.S. in Computer Science", "February 2022 – December 2026"]);
    const { content } = read({ ...doc0, runs: { [school[1].key]: "B.S. in Physics", [school[2].key]: "2021 – 2025" } });
    expect(content.entries[3]).toMatchObject({ title: "B.S. in Physics", organization: "PUC-SP", start: "2021", end: "2025" });
  });

  it("reads edited, added and deleted bullets, keeping their bold", () => {
    const d: Doc = { ...doc0, bullets: { "b0-1": "", "b1-0": "Built <i>live</i> dashboards &amp; alerts" }, added: [{ id: "new-1", after: "b0-0", text: "Mentored two interns" }] };
    const { content } = read(d);
    expect(content.entries[0].bullets).toEqual(["Cut p95 latency by 50% with <b>Redis</b> & caching", "Mentored two interns"]);
    expect(content.entries[1].bullets).toEqual(["Built <i>live</i> dashboards & alerts"]);
  });

  it("adds and drops entries from the form", () => {
    let d = withJob(body, doc0, { id: "job-1", title: "Staff Engineer", organization: "Gamma", location: "Remote", start: "2025-06", end: null, bullets: ["Led the platform team"] });
    d = withoutJob(body, d, "exp-1");
    d = withProject(body, d, { id: "new-p", title: "Rota", stack: "FastAPI, PostGIS", bullets: ["Routes by street light"] });
    d = withoutEntry(body, d, "Certifications/0");
    d = withLine(body, d, { id: "line-1", section: "Education", fields: ["MBA", "FGV", "2027 – 2028"] });
    const { content, keys } = read(d);
    expect(content.entries.map((e) => e.title)).toEqual(["Staff Engineer", "Backend Developer", "Rota", "pix-kit", "B.S. in Computer Science", "MBA"]);
    expect(keys).toEqual(["job-1", "e0", "new-p", "e2", "e3", "line-1"]);
    expect(content.entries[0]).toMatchObject({ type: "professional", organization: "Gamma", start: "2025-06", end: null, bullets: ["Led the platform team"] });
    expect(content.entries[2]).toMatchObject({ type: "project", hard_skills: ["FastAPI", "PostGIS"] });
    expect(content.entries[5]).toMatchObject({ type: "education", organization: "FGV", start: "2027", end: "2028" }); // years alone stay years
  });

  it("reads the header: name, links added and the summary", () => {
    const contact = fields().find((s) => s.title === "Contact")!.groups[0].fields;
    const name = contact[0];
    let d: Doc = { ...doc0, runs: { [name.key]: "Ana S. Souza" } };
    d = withLink(body, d, "Portfolio", "https://ana.dev");
    const { profile } = read(d).content;
    expect(profile.name).toBe("Ana S. Souza");
    expect(profile.links).toEqual([{ label: "GitHub", url: "https://github.com/ana" }, { label: "Portfolio", url: "https://ana.dev" }]);
    expect(profile.summary).toBe(base.profile.summary);
    expect(profile.address).toBe(base.profile.address);
    expect(profile.phone).toBe(base.profile.phone);
  });

  it("reads an edited summary, and an emptied one takes its heading along", () => {
    const [about] = fields().find((s) => s.title === "Summary")!.groups[0].fields;
    expect(read({ ...doc0, runs: { [about.key]: "I build APIs." } }).content.profile.summary).toBe("I build APIs.");
    const gone: Doc = { ...doc0, runs: { [about.key]: "" } };
    expect(read(gone).content.profile.summary).toBeNull();
    expect(withDoc(body, gone, [])).not.toContain("Summary");
  });

  it("leaves out the titles of empty sections when asked, as a template's preview does", () => {
    const only: ResumeContent = { ...base, entries: base.entries.filter((e) => e.type === "education").map((e) => ({ ...e, hard_skills: [] })) };
    const titles = (b: string) => [...b.matchAll(/ressection\{(.+?)\}/g)].map((m) => m[1]);
    expect(titles(buildBody(only, false))).toEqual(["Summary", "Education"]);
    expect(titles(buildBody(only))).toContain("Projects");
  });

  it("takes a link on a header that's only the email", () => {
    const bare: ResumeContent = { profile: { ...base.profile, address: null, phone: null, summary: null, links: [] }, entries: [] };
    const b = buildBody(bare);
    const d = withLink(b, startDoc(bare), "GitHub", "https://github.com/ana");
    expect(withDoc(b, d, [])).toContain("\\underline{GitHub}");
    expect(fold(bare, b, d).content.profile.links).toEqual([{ label: "GitHub", url: "https://github.com/ana" }]);
  });

  it("moves a skill taken off the skills line out of every entry", () => {
    const hard = fields().find((s) => s.title === "Technical Skills")!.groups[0].fields.at(-1)!;
    const { content } = read({ ...doc0, runs: { [hard.key]: "Python, React, Go" } });
    expect(content.entries.map((e) => e.hard_skills)).toEqual([["Python", "Go"], ["React"], [], [], []]);
  });
});

describe("one employer, two roles", () => {
  const [job] = base.entries;
  const two: ResumeContent = { ...base, entries: [job, { ...job, title: "Intern", start: "2023-01", end: "2024-02", bullets: ["Answered tickets"], hard_skills: [] }, { ...job, title: "Trainee", location: "Natal, BR", start: "2022-01", end: "2022-12", bullets: [], hard_skills: [] }, ...base.entries.slice(3)] };
  const tex = buildBody(two);
  const doc = startDoc(two);
  const lines = entriesOf(two).flatMap((e) => e.bullets);

  it("names the employer once, and again for another city", () => {
    expect([...withDoc(tex, doc, lines).matchAll(/\\role\{(.*?)\}\{(.*?)\}\{(.*?)\}/g)].map((m) => m.slice(1, 4))).toEqual([["Acme", "São Paulo, BR", "Backend Developer"], ["\\relax", "", "Intern"], ["Acme", "Natal, BR", "Trainee"], ["PUC-SP", "", "B.S. in Computer Science"]]);
  });

  it("reads both roles back whole, renamed with their employer", () => {
    expect(fold(two, tex, doc).content.entries).toEqual(two.entries);
    const [first, second] = outline(tex, doc, lines).find((s) => s.title === "Experience")!.groups;
    expect(second.fields.map((f) => f.hint)).toEqual(["Title", "Dates"]);
    const runs = { [first.fields[0].key]: "Acme Labs", [second.fields[0].key]: "Support Intern" };
    expect(fold(two, tex, { ...doc, runs }).content.entries.slice(0, 2).map((e) => [e.organization, e.title])).toEqual([["Acme Labs", "Backend Developer"], ["Acme Labs", "Support Intern"]]);
  });

  it("gives the second role its employer back when the first comes off", () => {
    const d = withoutJob(tex, doc, "exp-0");
    expect(withDoc(tex, d, lines)).toContain("\\role{Acme}");
    expect(fold(two, tex, d).content.entries[0]).toMatchObject({ title: "Intern", organization: "Acme" });
  });
});

describe("a certification's link", () => {
  const cert = { ...base.entries[4], title: "AWS & Cloud", url: "https://www.credly.com/badges/a_1" };
  const c: ResumeContent = { ...base, entries: [...base.entries.slice(0, 4), cert] };
  const tex = buildBody(c);

  it("links the name, and keeps, changes or drops the link", () => {
    const doc = startDoc(c);
    expect(withDoc(tex, doc, [])).toMatch(/\\textbf\{\\href\{https:\/\/www\.credly\.com\/badges\/a.*?\}\{\\underline\{AWS \\& Cloud\}\}\}/);
    expect(fold(c, tex, doc).content.entries[4]).toEqual(cert);
    const field = outline(tex, doc, []).find((s) => s.title === "Certifications")!.groups[0].fields[0];
    expect(field.link).toBeTruthy();
    expect(fold(c, tex, { ...doc, links: { ...doc.links, [field.was]: "" } }).content.entries[4].url).toBeNull();
  });
});

describe("a certification's exam code", () => {
  it.each([["AWS Cloud Practitioner", "AWS Cloud Practitioner (CLF-C02)"], ["Practitioner (CCP)", "Practitioner (CCP, CLF-C02)"]])("prints after %s, and is read back, renamed or taken off", (title, printed) => {
    const cert = { ...base.entries[4], title, code: "CLF-C02", url: "https://www.credly.com/badges/a_1" };
    const c: ResumeContent = { ...base, entries: [...base.entries.slice(0, 4), cert] };
    const [tex, doc] = [buildBody(c), startDoc(c)];
    expect(withDoc(tex, doc, [])).toContain(`{\\underline{${printed}}}`);
    expect(fold(c, tex, doc).content.entries[4]).toEqual(cert);
    const field = outline(tex, doc, []).find((s) => s.title === "Certifications")!.groups[0].fields[0];
    const typed = (v: string) => fold(c, tex, { ...doc, runs: { [field.key]: v } }).content.entries[4];
    expect(typed("Cloud (CLF-C02)")).toMatchObject({ title: "Cloud", code: "CLF-C02" });
    expect(typed("Cloud")).toMatchObject({ title: "Cloud", code: null });
  });
});

describe("grouped skills", () => {
  const grouped: ResumeContent = { ...base, skills: [{ label: "Languages", items: ["Python", "TypeScript"] }, { label: "Databases", items: ["PostgreSQL"] }] };

  it("writes a resume's groups, and one line of hard skills without them, never soft skills", () => {
    expect(buildBody(grouped)).toContain("\\textbf{Languages:} Python, TypeScript\\\\\n\\textbf{Databases:} PostgreSQL");
    expect(buildBody(base)).toContain("\\textbf{Skills:} Python, Redis, React, TypeScript");
    expect(buildBody(base)).not.toContain("Mentoring");
  });

  it("saves a group edited on the page as the resume's own", () => {
    const b = buildBody(grouped);
    const doc = startDoc(grouped);
    const line = outline(b, doc, []).find((s) => s.title === "Technical Skills")!.groups[1].fields.at(-1)!;
    const { content } = fold(grouped, b, { ...doc, runs: { [line.key]: "PostgreSQL, Redis" } });
    expect(content.skills).toEqual([{ label: "Languages", items: ["Python", "TypeScript"] }, { label: "Databases", items: ["PostgreSQL", "Redis"] }]);
    expect(content.entries.map((e) => e.hard_skills)).toEqual(base.entries.map((e) => e.hard_skills));
  });
});

describe("the Master's skills", () => {
  const groups = [{ label: "Languages", items: ["Python", "Java"] }, { label: "Databases", items: ["PostgreSQL"] }];
  it("keeps the CV's groups, drops what they no longer know and lists what the page says nowhere else", () => {
    expect(masterSkills(groups, base.entries, ["PostgreSQL"], "en")).toEqual([{ label: "Languages", items: ["Python"] }, { label: "Databases", items: ["PostgreSQL"] }, { label: "Skills", items: ["Redis", "React"] }]);
    expect(masterSkills(groups, [], [], "en")).toBeUndefined();
    expect(masterSkills([], base.entries, [], "en")).toBeUndefined();
  });
  it("stays within the eight lines a resume keeps", () => {
    const eight = Array.from({ length: 8 }, (_, i) => ({ label: `L${i}`, items: [`s${i}`] }));
    const got = masterSkills(eight, [], [...eight.flatMap((g) => g.items), "React"], "en")!;
    expect(got).toHaveLength(8);
    expect(got[7].items).toEqual(["s7", "React"]);
  });
});

describe("the document's setup", () => {
  it("opens with the saved font, size and margins and saves them back", () => {
    const saved = { ...base, setup: { font: "charter", size: null, margin: "wide" } };
    const doc = startDoc(saved);
    expect(doc.setup).toEqual({ font: "charter", margin: "wide" });
    const out = fold(saved, buildBody(saved), { ...doc, setup: { ...doc.setup, size: "12", margin: "" } });
    expect(out.content.setup).toEqual({ font: "charter", size: "12", margin: null });
  });
});

describe("dates in the resume's language", () => {
  it("writes and reads back years alone and Portuguese months", () => {
    expect(dates("2022", "2026")).toBe("2022 – 2026");
    expect(dates("2025-03", null, "pt-BR")).toBe("Março 2025 – Atual");
    expect(undates("Março 2025 – Atual")).toEqual({ start: "2025-03", end: null });
    expect(undates("2022 – 2026")).toEqual({ start: "2022", end: "2026" });
    expect(dates("2024", "2024")).toBe("2024");
    expect(undates("2024")).toEqual({ start: "2024", end: "2024" });
    expect(undates("February 2025 – Present")).toEqual({ start: "2025-02", end: null });
  });
  it("prints a Portuguese resume's headings in Portuguese, keeping the body's English keys", () => {
    const pt = { ...base, language: "pt-BR" as const };
    expect(buildBody(pt)).toContain("\\ressection{Experience}");
    expect(styled("\\documentclass{article}\n\\begin{document}", {}, "pt-BR")).toContain("\\csname rs@Experience\\endcsname{Experiência}");
    expect(styled("\\begin{document}", {})).toBe("\\begin{document}");
    expect(fold(pt, buildBody(pt), startDoc(pt)).content.language).toBe("pt-BR");
  });
});

describe("form labels", () => {
  it("prints sections with names of their own, and reads edits in them back", () => {
    const award = { ...base.entries[2], title: "2nd place", organization: "HackPUC", start: "2023-08", end: "2023-08", bullets: ["Won with a safe-route map"], hard_skills: [], section: "Hackathons & prizes" };
    const lead = { ...base.entries[0], title: "President", organization: "PUC Tech", bullets: ["Ran the weekly meetups"], hard_skills: [], section: "Leadership" };
    const own: ResumeContent = { ...base, language: "pt-BR", entries: [...base.entries, award, lead, { ...award, title: "Finalist", bullets: [] }] };
    const tex = buildBody(own);
    expect([...tex.matchAll(/ressection\{(.*)\}/g)].map((m) => m[1])).toEqual(["Summary", "Experience", "Projects", "Hackathons \\& prizes", "Leadership", "Education", "Certifications", "Technical Skills"]);
    const doc = startDoc(own);
    const again = (d: Doc) => fold(own, tex, d);
    expect(again(doc).keys).toEqual(["e0", "e1", "e2", "e5", "e7", "e6", "e3", "e4"]);
    expect(again(doc).content.entries.map((e) => e.section ?? "")).toEqual(["", "", "", award.section, award.section, "Leadership", "", ""]);
    const shown = outline(tex, doc, entriesOf(own).flatMap((e) => e.bullets));
    const [first, second] = shown.find((s) => s.title === "Hackathons & prizes")!.groups;
    const title = first.fields.find((f) => f.was === "2nd place")!;
    expect(again({ ...doc, runs: { [title.key]: "1st place" } }).content.entries[3]).toEqual({ ...award, title: "1st place" });
    // either kind of entry comes off by its id
    expect(again(withoutEntry(tex, doc, second.entry!)).keys).toEqual(["e0", "e1", "e2", "e5", "e6", "e3", "e4"]);
    const president = shown.find((s) => s.title === "Leadership")!.groups[0];
    expect(again(withoutEntry(tex, doc, president.entry!)).keys).toEqual(["e0", "e1", "e2", "e5", "e7", "e3", "e4"]);
  });

  it("keeps a job's labels when its company and place are empty", () => {
    const c: ResumeContent = { ...base, entries: [{ type: "professional", title: "Monitor de Cálculo I", organization: null, location: null, start: "2024", end: "2024", bullets: ["Ajudei 60 alunos"], hard_skills: [], soft_skills: [] }] };
    const job = outline(buildBody(c), startDoc(c), entriesOf(c).flatMap((e) => e.bullets)).find((s) => s.title === "Experience")!.groups[0];
    expect(job.fields.map((f) => [f.hint, f.was])).toEqual([["Title", "Monitor de Cálculo I"], ["Dates", "2024"]]);
  });
});

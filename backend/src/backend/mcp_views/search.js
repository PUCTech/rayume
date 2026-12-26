// ---- the job search: the piles and what to do next in the chat; every application, date and resume in full screen ---
const LANES = ["to_tailor", "ready_to_send", "applied", "interviewing", "offer", "closed"];
const STAGES = ["saved", "applied", "interviewing", "offer", "rejected", "withdrawn"];
const laneIs = (lane) => (j) => (lane === "closed" ? j.lane === "rejected" || j.lane === "withdrawn" : j.lane === lane);
const q = {
  data: null, all: null,         // show_job_search's answer, and its lists
  card: null,                    // show_job's, when the chat asked about one job
  tab: "next", from: null,       // the tab open, and the one Back goes to
  lane: null, find: "", past: false,
  job: null, shown: new Map(),   // the job open, and what's known about each: show_job's answers
  resume: null, papers: new Map(),
};
const d = {};
const narrow = () => app.clientWidth < 860;
const jobOf = (id) => q.all?.jobs.find((j) => j.job_id === id);
const dayTile = (key) => {
  const part = (options) => new Intl.DateTimeFormat(host.lang, { timeZone: "UTC", ...options }).format(noon(key)).replace(".", "");
  return el(`span.day${daysFrom(key) === 0 ? ".today" : ""}`, { "aria-hidden": "true" }, el("i", {}, part({ weekday: "short" })), el("b", {}, part({ day: "numeric" })));
};
// the company's logo, or its initial on a tile that's the same everywhere (frontend/app/[lang]/resumes/company.tsx)
function logo(company, src) {
  const n = [...company].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 6;
  const letter = () => el(`span.logo.c${n}`, { "aria-hidden": "true" }, company.trim()[0]?.toUpperCase());
  return src ? el("img.logo", { src, alt: "", onerror: (e) => e.target.replaceWith(letter()) }) : letter();
}
const pill = (lane) => el(`span.pill.${lane}`, {}, t.lanes[lane]);

// ---- the piles: a sheet for each application ----
function piles(counts, { drop = false, wait: blank = false } = {}) {
  const most = Math.max(...Object.values(counts), 1), step = Math.min(4, 46 / most);
  let k = 0;
  return el(`ol.piles${drop ? ".drop" : ""}`, {}, LANES.map((lane) => {
    const n = counts[lane], sheets = Math.min(n, 46);
    const pile = el(`span.pile.${lane}`, { style: `height:${(48 + most * step).toFixed(1)}px` }, sheets
      ? Array.from({ length: sheets }, (_, i) => el(i === sheets - 1 ? "i.top" : "i", { style: `bottom:${(i * n / sheets * step).toFixed(2)}px;--n:${k++};--x:${[0, 1, -1, .5, -.5][i % 5]}px` }))
      : el("i.none"));
    return el("li", {}, blank ? [pile, el("span.bone")]
      : el("button", { disabled: !n, onclick: () => { q.lane = lane; q.job = null; go("applications"); } }, pile, el("b", {}, String(n)), el("span", {}, lane === "closed" ? t.closed : t.lanes[lane])));
  }));
}
const counted = (lanes) => ({ ...lanes, closed: lanes.rejected + lanes.withdrawn });

// ---- one thing to do ----
function step(x, { act = false } = {}) {
  const e = x.event, soon = e && daysFrom(dayOf(e)) <= 1;
  const line = e ? [t.kinds[e.kind], e.place && el("span", {}, `, ${e.place}`)] : x.what === "send" ? t.send : x.what === "follow_up" ? t.follow(ago(x.since)) : t.tailor;
  return el("li.row", {}, el("button.open", { onclick: () => openJob(x.job_id) }, logo(x.company, jobOf(x.job_id)?.logo),
    el("span.txt", {}, el("span.cut", {}, el("b", {}, x.company), el("span.muted", {}, `  ${x.title}`)), el("span.muted.cut", {}, line)),
    e ? el(`span.at${soon ? ".soon" : ""}`, {}, when(e)) : null, act ? null : icon("next")), act ? actionFor(x) : null);
}
const chatAsk = (label, text, main = false) => el(`button.btn.small${main ? ".main" : ".quiet"}`, { onclick: () => { host.message(text); toast(t.asked); if (host.mode === "fullscreen") host.fill(false); } }, label);
function actionFor(x, main = false) {
  if (x.what === "send") return el(`button.btn.small${main ? ".main" : ".quiet"}`, { onclick: (e) => move(x, "applied", e.target) }, t.iSent);
  if (x.what === "tailor") return chatAsk(t.tailorIt, t.doTailor(x), main);
  if (x.what === "follow_up") return [chatAsk(t.writeFollow, t.doFollow(x), main), el("button.btn.small.plain", { onclick: (e) => busy(e.target, () => changed("dismiss_follow_up", { job_id: x.job_id })) }, t.stopFollow)];
  return x.event?.kind === "interview" ? chatAsk(t.prepare, t.doPrepare(x), main) : null;
}

// ---- in the chat ----
function inline() {
  if (q.card) return inlineJob();
  const { next, more_next, lanes, email_checked_on } = q.data, none = !Object.values(lanes).some(Boolean);
  const first = !q.dropped;
  q.dropped = true;
  const rows = next.slice(0, 4), rest = next.length - rows.length + more_next;
  app.replaceChildren(
    el("header.head", {}, el("h1", {}, t.title)),
    none ? el("div.note", {}, el("h2", {}, t.noJobs), el("p", {}, t.noJobsWhy), checkMail(false)) : piles(counted(lanes), { drop: first }),
    ...(none ? [] : [rows.length ? el("ul.rows", {}, rows.map((x) => step(x)), rest > 0 && el("li", {}, el("button.more", { onclick: () => go("next") }, t.more(rest)))) : el("p.quiet-line.muted", {}, t.nothing)]),
    none ? "" : el("footer.foot", {}, el("p.muted.cut", {}, email_checked_on && t.checked(ago(email_checked_on))),
      el("div.tools", {}, checkMail(app.clientWidth < 460), el("button.btn.main", { onclick: () => go(q.tab) }, app.clientWidth < 460 ? t.open : t.openSearch))));
}
const checkMail = (small) => el(`button.btn.quiet${small ? ".icon" : ""}`, { onclick: () => { host.message(t.doCheck); toast(t.asked); }, "aria-label": small ? t.check : null }, icon("mail"), small ? null : t.check);
function inlineJob() {
  const j = q.card.job, next = stepOf(j);
  app.replaceChildren(
    el("header.jobhead", {}, logo(j.company, q.card.logo), el("div.name", {}, el("h1.cut", {}, j.title), el("p.muted.cut", {}, j.company)), pill(j.lane)),
    el("div.brief", {}, paperOf(j, 148), el("div.facts", {}, j.dates.filter(isAhead).slice(0, 2).map((e) => dateRow(e)), happened(j, 3))),
    el("footer.foot", {}, el("span.name"), el("div.tools", {}, next && actionFor(next), el("button.btn.main.small", { onclick: () => { q.job = j.job_id; go("applications"); } }, t.open))));
}

// ---- the whole screen ----
function build() {
  const tabs = [["next", t.next], ["applications", t.applications], ["calendar", t.calendar], ["resumes", t.resumes]];
  app.replaceChildren(
    el("header.bar", {}, el("h1.name.cut", {}, t.title),
      d.tabs = el("div.tabs", { role: "tablist" }, tabs.map(([k, name]) => el("button", { role: "tab", "aria-selected": String(q.tab === k), onclick: () => { q.from = null; q.job = q.resume = null; go(k); } }, name))),
      el("div.tools", {}, checkMail(app.clientWidth < 960), host.mode === "fullscreen" ? null : el("button.btn.plain.icon", { onclick: () => host.fill(false), "aria-label": t.close }, icon("shut")))),
    d.body = el("div.page", { role: "tabpanel" }), d.toast ??= el("div.toast", { hidden: true }));
  ({ next: nextTab, applications: jobsTab, calendar: datesTab, resumes: resumesTab })[q.tab]();
}
function go(tab) {
  if (tab !== q.tab) q.tab = tab;
  if (!host.big) return host.fill(true); // onshape draws it
  render();
}
async function render() {
  if (!host.big) return q.data || q.card ? inline() : waiting0();
  if (!q.data) {
    app.replaceChildren(el("div.page", {}, piles({ to_tailor: 4, ready_to_send: 2, applied: 7, interviewing: 2, offer: 1, closed: 3 }, { drop: true, wait: true })));
    try { await refresh(); await lifted; } catch (e) { return app.replaceChildren(el("div.note", { role: "alert" }, el("p", {}, why(e)), el("button.btn.quiet", { onclick: render }, t.retry))); }
  }
  build();
}
async function refresh() {
  const { data, meta } = await host.call("show_job_search", {});
  q.data = data;
  q.all = meta["rayume/search"];
}
const empty = (title, text) => el("div.note", {}, el("h2", {}, title), el("p", {}, text));

function nextTab() {
  const { lanes, news, email_checked_on } = q.data, steps = q.all.steps;
  const none = !Object.values(lanes).some(Boolean);
  d.body.replaceChildren(el("div.sheetful", {}, none ? empty(t.noJobs, t.noJobsWhy) : [piles(counted(lanes), { drop: !q.dropped }),
    el(`div.cols${news.length ? "" : ".one"}`, {},
      el("section", {}, news.length ? el("h2", {}, t.next) : null, steps.length ? el("ul.rows", {}, steps.map((x) => step(x, { act: true }))) : el("p.muted.quiet-line", {}, t.nothing)),
      news.length ? el("section", {}, el("h2", {}, t.happened), el("ul.rows.news", {}, news.map((n) => el("li.row", {},
        el("button.open", { onclick: () => openJob(n.job_id) }, logo(n.company, jobOf(n.job_id)?.logo), el("span.txt", {}, el("span.cut", {}, el("b", {}, n.company), el("span.muted", {}, `  ${ago(n.happened_on)}`)), el("span", {}, t.news[n.kind]), el("span.muted.two", {}, n.summary))))))) : null)],
  email_checked_on && el("p.muted.checked", {}, t.checked(ago(email_checked_on)))));
  q.dropped = true;
}

// a list beside what's open in it; on a narrow screen, one or the other
function beside(list, pane, open) {
  const one = narrow();
  d.body.replaceChildren(el(`div.two${one ? ".one" : ""}`, {}, one && open ? null : list, one && !open ? null : pane));
}
const back = (clear) => (narrow() ? el("button.btn.plain.small.back", { onclick: () => { clear(); const to = q.from ?? q.tab; q.from = null; go(to); } }, icon("prev"), t.backTo) : null);

function jobsTab() {
  const all = q.all.jobs;
  if (!all.length) return d.body.replaceChildren(empty(t.noJobs, t.noJobsWhy));
  const rows = el("ul.rows.pick");
  const fill = () => {
    const words = q.find.toLowerCase().split(/\s+/).filter(Boolean);
    const list = all.filter((j) => (!q.lane || laneIs(q.lane)(j)) && words.every((w) => `${j.company} ${j.title}`.toLowerCase().includes(w)));
    rows.replaceChildren(...list.map((j) => el("li.row", {}, el("button.open", { "aria-pressed": String(j.job_id === q.job), "data-job": j.job_id, onclick: () => openJob(j.job_id) }, logo(j.company, j.logo),
      el("span.txt", {}, el("b.cut", {}, j.company), el("span.muted.cut", {}, j.title)), pill(j.lane)))),
      ...(list.length ? [] : [el("li.note", {}, t.none, el("br"), el("button.btn.quiet.small", { onclick: () => { q.find = ""; q.lane = null; jobsTab(); } }, t.clear))]),
      ...(q.all.more_jobs ? [el("li", {}, el("button.more", { onclick: () => host.open(q.data.url) }, t.whole))] : []));
    return list;
  };
  const counts = counted(q.data.lanes);
  const list = fill();
  if (!q.job && !narrow()) q.job = list[0]?.job_id ?? null;
  for (const b of rows.querySelectorAll("[data-job]")) b.setAttribute("aria-pressed", String(b.dataset.job === q.job));
  const chip = (lane, name) => el("button.chip", { "aria-pressed": String(q.lane === lane), onclick: () => { q.lane = lane; q.job = narrow() ? null : q.job; jobsTab(); } }, name);
  d.pane = el("section.pane", { tabindex: "0", "aria-label": t.applications });
  beside(el("section.list", {},
    el("div.finder", {}, el("input", { type: "search", placeholder: t.find, "aria-label": t.find, value: q.find, oninput: (e) => { q.find = e.target.value; fill(); } }),
      el("div.chips", {}, chip(null, t.all), LANES.filter((l) => counts[l]).map((l) => chip(l, l === "closed" ? t.closed : t.lanes[l])))),
    rows), d.pane, q.job);
  if (q.job) jobPane();
  rows.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest" });
}
function openJob(id) {
  q.from = host.big && q.tab !== "applications" ? q.tab : null;
  q.job = id;
  if (q.lane && !(q.all && laneIs(q.lane)(jobOf(id) ?? {}))) q.lane = null;
  if (host.big && q.tab === "applications" && !narrow()) {
    for (const b of d.body.querySelectorAll("[data-job]")) b.setAttribute("aria-pressed", String(b.dataset.job === id));
    return jobPane();
  }
  go("applications");
}
async function jobPane() {
  const id = q.job, pane = d.pane, first = back(() => { q.job = null; });
  pane.scrollTop = 0;
  if (!q.shown.has(id)) {
    const j = jobOf(id);
    pane.replaceChildren(...[first, j && jobHead(j, j.logo), el("div.bones", {}, [60, 88, 72, 40].map((w) => el("i.bone", { style: `width:${w}%` })))].filter(Boolean));
    try { await know(id); await lifted; } catch (e) { if (q.job === id) pane.append(el("p.fails", { role: "alert" }, why(e))); return; }
    if (q.job !== id || d.pane !== pane) return;
  }
  const { job: j, logo: src } = q.shown.get(id), x = stepOf(j);
  host.tell(t.told.job(j));
  const ahead = j.dates.filter(isAhead), past = j.dates.filter((e) => !isAhead(e));
  const part = (title, ...kids) => el("section.part", {}, el("h2", {}, title), ...kids);
  pane.replaceChildren(...[first, jobHead(j, src),
    el("div.acts", {}, x && actionFor(x, true), j.url && el("button.btn.small.quiet", { onclick: () => host.open(j.url) }, icon("out"), t.openPosting)),
    el("div.stages", { role: "group", "aria-label": t.stage }, STAGES.map((stage) => el("button.chip", { "aria-pressed": String(j.stage === stage), onclick: (e) => j.stage !== stage && move(j, stage, e.target) }, t.stages[stage]))),
    el("div.detail", {}, el("div", {},
      ahead.length ? part(t.dates, ahead.map((e) => dateRow(e, true))) : null,
      part(t.happened, happened(j)),
      past.length ? part(t.past, past.map((e) => dateRow(e))) : null,
      j.not_shown?.length ? part(t.missing, el("ul.words", {}, j.not_shown.map((w) => el("li", {}, w)))) : null,
      j.notes ? part(t.notes, el("p.notes", {}, j.notes)) : null),
      paperOf(j, 208, true))].filter(Boolean));
}
const jobHead = (j, src) => el("header.jobhead", {}, logo(j.company, src), el("div.name", {}, el("h1", {}, j.title), el("p.muted", {}, [j.company, j.fit != null && t.fit(j.fit)].filter(Boolean).join(", "))));
async function know(id) {
  const { data, meta } = await host.call("show_job", { job_id: id });
  q.shown.set(id, { job: data, logo: meta["rayume/job"]?.logo });
}
const isAhead = (e) => (e.starts_at ? new Date(e.starts_at).getTime() + (e.minutes ?? 60) * 6e4 > Date.now() : daysFrom(e.day) >= 0);
// what this job asks for next: from the list of steps, or worked out as the server does when only the job is here
function stepOf(j) {
  const known = q.all?.steps.find((x) => x.job_id === j.job_id);
  if (known) return known;
  const base = { job_id: j.job_id, company: j.company, title: j.title, resume_id: j.resumes[0]?.resume_id }, e = j.dates.find(isAhead);
  return e ? { ...base, what: "date", event: e } : j.lane === "ready_to_send" ? { ...base, what: "send" } : j.lane === "to_tailor" ? { ...base, what: "tailor" } : j.stage === "interviewing" ? { ...base, what: "date", event: { kind: "interview" } } : null;
}

function dateRow(e, save = false) {
  return el("div.date", {}, dayTile(dayOf(e)), el("span.txt", {}, el("b", {}, t.kinds[e.kind]), el("span.muted", {}, [when(e), e.starts_at && e.minutes && t.minutes(e.minutes), e.place].filter(Boolean).join(", ")), e.note && el("span.muted", {}, e.note)),
    save ? el("button.btn.small.quiet", { onclick: (ev) => busy(ev.currentTarget, () => toCalendar(e)) }, icon("calendar"), t.toCalendar) : null);
}
async function toCalendar(e) {
  const { data } = await host.call("get_event_file", { event_id: e.event_id });
  if (!(await host.save(data.name, "text/calendar", { text: data.text })) && q.site) host.open(`${q.site}/calendar`);
}
// from the last thing that happened back to the day it was saved
function happened(j, most = 99) {
  const list = [...j.news.map((n) => ({ on: n.happened_on, what: t.news[n.kind], text: n.summary, news: n.news_id, kind: n.kind })), j.applied_on && { on: j.applied_on, what: t.youApplied, kind: "applied" }, { on: j.saved_on, what: t.youSaved }].filter(Boolean).slice(0, most);
  return el("ol.story", {}, list.map((x) => el(`li.${x.kind ?? "saved"}`, {}, el("p", {}, el("b", {}, x.what), el("span.muted", {}, `  ${ago(x.on)}`)), x.text && el("p.muted", {}, x.text),
    x.news && most > 9 ? el("button.btn.small.quiet", { onclick: (e) => busy(e.currentTarget, async () => { await changed("undo_news", { news_id: x.news }, j.job_id); toast(t.takenBack); }) }, icon("undo"), t.undo) : null)));
}

// ---- changes ----
async function busy(button, work) {
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  try { await work(); } catch (e) { toast(why(e)); } finally { if (button.isConnected) { button.disabled = false; button.removeAttribute("aria-busy"); } }
}
async function changed(tool, args, id = args.job_id) {
  await host.call(tool, args);
  await Promise.all([refresh(), q.shown.has(id) || q.job === id ? know(id) : null]);
  if (q.card?.job.job_id === id && q.shown.has(id)) q.card = q.shown.get(id);
  await lifted;
  render();
}
// a move out of saved needs its day, and the resume that went: the one tailored to it, as the site records it
function move(j, stage, button) {
  const job = q.shown.get(j.job_id)?.job ?? jobOf(j.job_id) ?? j, was = job.stage ?? "saved", today = dayKey(new Date());
  const resume = job.resumes?.[0]?.resume_id ?? j.resume_id ?? q.all?.resumes.find((r) => r.job_id === j.job_id)?.resume_id;
  const args = (to, first) => ({ job_id: j.job_id, stage: to, ...(to === "saved" ? {} : { stage_on: today }), ...(first ? { applied_on: today, ...(resume ? { resume_id: resume } : {}) } : {}) });
  return busy(button, async () => {
    await changed("update_job", args(stage, stage !== "saved" && !job.applied_on));
    host.tell(t.told.moved({ ...job, stage }));
    // back to saved forgets the day and the resume, so only a first move is undone from here
    const undo = was === "saved" || stage !== "saved" ? () => changed("update_job", args(was, false)) : null;
    toast(t.marked(t.stages[stage].toLowerCase()), undo);
  });
}
let hiding;
function toast(text, undo) {
  d.toast ??= el("div.toast", { hidden: true });
  if (!d.toast.isConnected) app.append(d.toast);
  d.toast.replaceChildren(el("span", {}, text), ...(undo ? [el("button.btn.small", { onclick: (e) => busy(e.currentTarget, async () => { await undo(); d.toast.hidden = true; }) }, t.undo)] : []));
  d.toast.hidden = false;
  say(text);
  clearTimeout(hiding);
  hiding = setTimeout(() => { d.toast.hidden = true; }, undo ? 9000 : 4000);
}

// ---- dates: the month, and what's in it ----
const monthName = (month) => new Intl.DateTimeFormat(host.lang, { timeZone: "UTC", month: "long", year: "numeric" }).format(noon(`${month}-15`));
function monthGrid(events) {
  const month = (q.month ??= dayKey(new Date()).slice(0, 7)), [y, m] = month.split("-").map(Number), today = dayKey(new Date());
  const turn = (by) => () => { q.month = new Date(Date.UTC(y, m - 1 + by, 15)).toISOString().slice(0, 7); datesTab(); };
  // the week starts where the language's calendars start it: Sunday in both
  const lead = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(), days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const byDay = Map.groupBy ? Map.groupBy(events, dayOf) : events.reduce((all, e) => all.set(dayOf(e), [...(all.get(dayOf(e)) ?? []), e]), new Map());
  const names = Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(host.lang, { timeZone: "UTC", weekday: "narrow" }).format(new Date(Date.UTC(2023, 0, 1 + i))));
  return el("section.grid", {}, el("header", {}, el("h2", {}, monthName(month)), el("button.btn.plain.icon.small", { onclick: turn(-1), "aria-label": t.monthBefore }, icon("prev")), el("button.btn.plain.icon.small", { onclick: turn(1), "aria-label": t.monthAfter }, icon("next"))),
    el("div.days", {}, names.map((n) => el("i", { "aria-hidden": "true" }, n)), Array.from({ length: lead }, () => el("span")), Array.from({ length: days }, (_, i) => {
      const key = `${month}-${String(i + 1).padStart(2, "0")}`, here = byDay.get(key);
      const kids = [String(i + 1), here && el("span.dots", {}, here.slice(0, 3).map((e) => el(`i.${e.kind}`)))];
      const cls = `${key === today ? ".now" : ""}${key < today ? ".gone" : ""}`;
      return here ? el(`button.has${cls}`, { "aria-label": `${dayName(key, { long: true })}: ${here.map((e) => `${t.kinds[e.kind]}, ${e.company}`).join("; ")}`, onclick: () => showDay(key) }, kids) : el(`span${cls}`, {}, kids);
    })));
}
function showDay(key) {
  if (key < dayKey(new Date()) && !q.past) { q.past = true; datesTab(); }
  const rows = [...d.body.querySelectorAll(`[data-day="${key}"]`)];
  rows[0]?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  for (const r of rows) { r.classList.remove("shown"); void r.offsetWidth; r.classList.add("shown"); }
}
function datesTab() {
  const all = q.all.events, key = (e) => dayOf(e) + (e.starts_at ?? "");
  const ahead = all.filter(isAhead).sort((a, b) => key(a).localeCompare(key(b))), past = all.filter((e) => !isAhead(e)).sort((a, b) => key(b).localeCompare(key(a)));
  const row = (save) => (e) => el("li.row.event", { "data-day": dayOf(e) }, el("button.open", { onclick: () => openJob(e.job_id) }, dayTile(dayOf(e)), logo(e.company, jobOf(e.job_id)?.logo),
    el("span.txt", {}, el("span.cut", {}, el("b", {}, t.kinds[e.kind]), el("span.muted", {}, `  ${e.company}`)), el("span.muted.cut", {}, [clock(e), e.starts_at && e.minutes && t.minutes(e.minutes), e.place, e.title].filter(Boolean).join(", ")))),
    save ? el("button.btn.small.quiet", { onclick: (ev) => busy(ev.currentTarget, () => toCalendar(e)) }, icon("calendar"), t.toCalendar) : null);
  const months = (list, save) => {
    const groups = [];
    for (const e of list) { const month = dayOf(e).slice(0, 7); if (groups.at(-1)?.month !== month) groups.push({ month, list: [] }); groups.at(-1).list.push(e); }
    return groups.map((g) => el("section.month", {}, el("h2", {}, monthName(g.month)), el("ul.rows", {}, g.list.map(row(save)))));
  };
  d.body.replaceChildren(el("div.sheetful.dates", {}, monthGrid(all), el("div", {}, ahead.length ? months(ahead, true) : empty(t.noDates, t.noDatesWhy),
    past.length ? (q.past ? [el("h2.pasthead", {}, t.past), months(past, false)] : el("button.btn.quiet.small.showpast", { onclick: () => { q.past = true; datesTab(); } }, t.past)) : null)));
}

// ---- resumes ----
function paper(id, version) {
  const key = `${id}:${version ?? ""}`;
  if (!q.papers.has(key)) {
    const got = host.call("get_resume_pdf", { resume_id: id, ...(version ? { version } : {}) }).then(async ({ data, meta }) => ({ card: data, b64: meta["rayume/pdf"], pdf: await openPdf(meta["rayume/pdf"]) }));
    got.catch(() => q.papers.delete(key));
    q.papers.set(key, got);
  }
  return q.papers.get(key);
}
// the page that went with an application, or the one waiting to go
function paperOf(j, width, named = false) {
  const sent = j.sent_resume, r = sent ?? j.resumes[0];
  if (!r) return null;
  const id = r.resume_id, version = sent?.version, place = el("span.place", {}, settingPage(width));
  paper(id, version).then(async ({ pdf }) => place.replaceChildren(await drawPage(pdf, 1, width, { words: false, lands: true })), () => place.replaceChildren(el("p.muted.fails", { style: `width:${width}px` }, t.errors.render_failed)));
  return el("figure.went", {}, named && el("figcaption", {}, el("h2", {}, sent ? t.sent : t.tailored), el("span.muted", {}, t.version(r.version))),
    el("button.look", { "aria-label": t.seeResume, onclick: () => { q.from = host.big ? q.tab : null; q.resume = { id, version }; go("resumes"); } }, place));
}
function resumesTab() {
  const all = q.all.resumes;
  if (!all.length) return d.body.replaceChildren(empty(t.noResumes, t.noResumesWhy));
  if (!q.resume && !narrow()) q.resume = { id: all[0].resume_id };
  d.pane = el("section.pane.reader", { tabindex: "0", "aria-label": t.resumes });
  beside(el("section.list", {}, el("ul.rows.pick", {}, all.map((r) => el("li.row", {}, el("button.open", { "aria-pressed": String(r.resume_id === q.resume?.id), "data-resume": r.resume_id, onclick: () => { q.resume = { id: r.resume_id }; if (narrow()) return resumesTab(); for (const b of d.body.querySelectorAll("[data-resume]")) b.setAttribute("aria-pressed", String(b.dataset.resume === r.resume_id)); readerPane(); } },
    icon("page"), el("span.txt", {}, el("b.cut", {}, r.title), el("span.muted.cut", {}, ago(dayKey(new Date(r.updated_at)))))))))), d.pane, q.resume);
  if (q.resume) readerPane();
}
async function readerPane() {
  const { id, version } = q.resume, mine = q.resume, pane = d.pane, first = back(() => { q.resume = null; });
  const width = Math.min(Math.max(pane.clientWidth - (narrow() ? 28 : 64), 200), 760);
  const place = el("div.pages", {}, settingPage(width));
  const known = q.all.resumes.find((r) => r.resume_id === id);
  const head = (card, b64) => el("header.jobhead", {}, first, el("div.name", {}, el("h1.cut", {}, card?.title ?? known?.title ?? ""), el("p.muted", {}, card && (version && !card.current ? t.asSent(card.version) : t.version(card.version)))),
    card && el("div.tools", {}, el("button.btn.quiet.icon", { "aria-label": t.downloadPdf, onclick: () => download(card, b64) }, icon("down")), card.current !== false ? chatAsk(t.changes, t.showResume(card)) : null, el("button.btn.quiet.icon", { "aria-label": t.inRayume, onclick: () => host.open(card.editor_url) }, icon("out"))));
  pane.replaceChildren(head(), place);
  try {
    const { card, b64, pdf } = await paper(id, version);
    const sheets = [];
    for (let n = 1; n <= pdf.pages; n++) sheets.push(await drawPage(pdf, n, width, { lands: true }));
    if (q.resume !== mine || d.pane !== pane) return;
    pane.replaceChildren(head(card, b64), el("div.pages", {}, sheets));
  } catch (e) { if (q.resume === mine) place.replaceChildren(el("div.note", { role: "alert" }, el("p", {}, why(e)), el("button.btn.quiet", { onclick: readerPane }, t.retry))); }
}

// ---- answers ----
const waiting0 = (one) => app.replaceChildren(...(one
  ? [el("header.jobhead", {}, el("i.bone.logo"), el("div.name", {}, el("i.bone", { style: "width:46%" }), el("i.bone", { style: "width:28%" }))), el("div.brief", {}, el("span.place", {}, settingPage(148)), el("div.facts", {}, [70, 90, 54].map((w) => el("i.bone", { style: `width:${w}%` }))))]
  : [el("header.head", {}, el("h1", {}, t.title)), piles({ to_tailor: 4, ready_to_send: 2, applied: 7, interviewing: 2, offer: 1, closed: 3 }, { drop: true, wait: true }), el("ul.rows", {}, [1, 2, 3].map(() => el("li.row.blank", {}, el("i.bone.logo"), el("span.txt", {}, el("i.bone", { style: "width:52%" }), el("i.bone", { style: "width:34%" }))))) ]));
wait = (args) => waiting0(!!args.job_id);
draw = (result) => {
  const data = result.structuredContent, meta = result._meta ?? {};
  if (result.isError || !data) return app.replaceChildren(el("div.note", { role: "alert" }, el("p", {}, why(result.content?.[0]?.text ?? ""))));
  Object.assign(q, { data: null, all: null, card: null, job: null, resume: null, dropped: false });
  q.shown.clear();
  q.site = meta["rayume/job"]?.site ?? (data.url && new URL(data.url).origin);
  if (data.job_id) { q.card = { job: data, logo: meta["rayume/job"]?.logo }; q.shown.set(data.job_id, q.card); q.job = data.job_id; q.tab = "applications"; }
  else { q.data = data; q.all = meta["rayume/search"] ?? { steps: data.next, jobs: [], events: [], resumes: [], more_jobs: 0 }; }
  render();
};
host.onshape = (big) => { if (!big) q.from = null; render(); };
onspeak = () => { if (q.data || q.card) render(); };
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && root.classList.contains("grown")) host.fill(false); });
let seenWidth = innerWidth, redraw;
addEventListener("resize", () => { if (Math.abs(innerWidth - seenWidth) < 12) return; seenWidth = innerWidth; clearTimeout(redraw); redraw = setTimeout(async () => { await lifted; if (q.data || q.card) render(); }, 160); });
waiting0();
start();

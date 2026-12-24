// ---- the resume: its pages in the chat; in full screen also what changed, its look and its versions ----------------
const FONTS = [["times", "Times"], ["palatino", "Palatino"], ["charter", "Charter"], ["modern", "Latin Modern"], ["helvetica", "Helvetica"]];
const SIZES = [["10", "10 pt"], ["11", "11 pt"], ["12", "12 pt"]];
const SHEET = 500; // as wide as the page gets in the chat
const s = {
  card: null, b64: null, pdf: null, changes: [], looks: [], page: 1, zoom: 1, tab: "changes", on: null, marks: true,
  both: null,    // beside the Master Resume: { master, mine }, each with its words marked by the typesetting
  side: "mine",  // which one a narrow screen shows
  old: null,     // an older version being looked at: { version, pdf, b64, card }
  pick: null, tried: null, // the look picked, and its page: { pdf, b64 }
  versions: null, busy: 0, failed: null,
};

const d = {};
function build() {
  d.title = el("h1.cut"); d.meta = el("p.muted.cut");
  d.big = el("header.bar", {}, el("div.name", {}, d.title, d.meta), d.tools = el("div.tools"));
  d.board = el("div.board"); d.ground = el("div.ground", { onclick: tapped }, d.board);
  d.banner = el("div.banner", { hidden: true }); d.zoom = el("div.zoom"); d.sides = el("div.tabs.sides", { role: "tablist" }); d.pager = el("div.pager");
  d.busy = el("div.typesetting", { hidden: true }, el("span", {}, el("i"), el("i"), el("i")), d.busyText = el("b"));
  d.stage = el("section.stage", {}, d.sides, d.ground, d.banner, d.pager, d.zoom, d.busy);
  d.tabs = el("div.tabs", { role: "tablist" }); d.body = el("div.body", { role: "tabpanel" }); d.panel = el("aside.panel", {}, el("div.tabrow", {}, d.tabs), d.body);
  d.work = el("div.work", {}, d.stage, d.panel);
  d.foot = el("footer.foot");
  d.ask = el("div.ask", { hidden: true, role: "group" });
  app.append(d.big, d.work, d.foot, d.ask);
}

const live = () => !!s.card && s.card.current !== false;
const shownPdf = () => s.old?.pdf ?? s.tried?.pdf ?? s.pdf;
const shownFile = () => s.old ?? (s.tried ? { b64: s.tried.b64, card: s.card } : s);
const lookOf = (c) => ({ template: c.template, font: c.setup?.font ?? null, size: c.setup?.size ?? null, margin: c.setup?.margin ?? null });
const sameLook = (a, b) => ["template", "font", "size", "margin"].every((k) => (a[k] ?? null) === (b[k] ?? null));
const narrow = () => app.clientWidth < 760;

// ---- the frame around the page ----
function frame() {
  if (!s.card) return;
  const c = s.card, big = !!host.big, lines = s.changes.length;
  document.title = c.title;
  d.big.hidden = d.panel.hidden = d.zoom.hidden = !big;
  d.panel.hidden = !big || !live();
  d.foot.hidden = big;
  // it scrolls, so the keyboard gets there too
  if (big) for (const [k, v] of [["tabindex", "0"], ["role", "region"], ["aria-label", c.title]]) d.ground.setAttribute(k, v);
  else for (const k of ["tabindex", "role", "aria-label"]) d.ground.removeAttribute(k);
  d.title.textContent = c.title;
  d.meta.textContent = live() ? `${t.version(c.version)}, ${nameOfLook(c.template)}` : t.asSent(c.version);
  const buttons = (small) => [
    el(`button.btn.quiet${small ? ".icon" : ""}`, { onclick: () => { const f = shownFile(); download(f.card, f.b64); }, "aria-label": small ? t.downloadPdf : null }, icon("down"), small ? null : t.download),
  ];
  d.tools.replaceChildren(
    ...buttons(narrow()),
    el(`button.btn.quiet${narrow() ? ".icon" : ""}`, { onclick: () => host.open(c.editor_url), "aria-label": narrow() ? t.inRayume : null }, icon("out"), narrow() ? null : t.inRayume),
    ...(host.mode === "fullscreen" ? [] : [el("button.btn.plain.icon", { onclick: () => host.fill(false), "aria-label": t.close }, icon("shut"))]),
  );
  d.foot.replaceChildren(
    el("div.name", {}, el("h1.cut", {}, c.title), el("p.muted.cut", {}, s.both ? t.beside : !live() ? t.asSent(c.version) : lines ? t.changed(lines) : t.same)),
    el("div.tools", {}, ...buttons(app.clientWidth < 460), el("button.btn.main", { onclick: () => host.fill(true) }, live() && !s.both && app.clientWidth >= 560 ? t.openFull : t.open)),
  );
  d.pager.hidden = big || !!s.both || (shownPdf()?.pages ?? 1) < 2;
  if (!d.pager.hidden) d.pager.replaceChildren(
    el("button.btn.plain.icon.small", { onclick: () => turn(-1), disabled: s.page === 1, "aria-label": t.before }, icon("prev")),
    el("span", {}, t.page(s.page, shownPdf().pages)),
    el("button.btn.plain.icon.small", { onclick: () => turn(1), disabled: s.page === shownPdf().pages, "aria-label": t.after }, icon("next")));
  d.zoom.replaceChildren(
    el("button.btn.plain.icon.small", { onclick: () => zoomTo(STEPS.findLast((z) => z < s.zoom - .01)), disabled: s.zoom <= STEPS[0], "aria-label": t.zoomOut }, icon("minus")),
    el("button.level", { onclick: () => zoomTo(1) }, `${Math.round(s.zoom * 100)}%`),
    el("button.btn.plain.icon.small", { onclick: () => zoomTo(STEPS.find((z) => z > s.zoom + .01)), disabled: s.zoom >= STEPS.at(-1), "aria-label": t.zoomIn }, icon("plus")));
  const one = !!s.both && oneSide();
  d.sides.hidden = !one;
  if (one) d.sides.replaceChildren(...[["mine", t.mine], ["master", t.master]].map(([k, name]) => el("button", { role: "tab", "aria-selected": String(s.side === k), onclick: () => { s.side = k; frame(); pages(); } }, name)));
  d.banner.hidden = !s.old;
  if (s.old) d.banner.replaceChildren(el("span", {}, t.looking(s.old.version)), el("button.btn.quiet.small", { onclick: leaveOld }, t.toNow), el("button.btn.main.small", { onclick: bringBack }, t.restore));
  d.busy.hidden = !s.busy;
  d.busyText.textContent = t.trying;
  d.stage.classList.toggle("busy", !!s.busy);
}
const nameOfLook = (slug) => s.looks.find((x) => x.slug === slug)?.name ?? slug;

// ---- the paper ----
const oneSide = () => (host.big ? d.stage.clientWidth < 640 : app.clientWidth < 520);
let drawing = 0, drawn = null;
async function pages() {
  if (!s.card || (!shownPdf() && !s.both)) return;
  const run = ++drawing, big = !!host.big, pad = big ? (narrow() ? 14 : 32) : app.clientWidth < 460 ? 16 : 24;
  const avail = Math.max(d.ground.clientWidth - pad * 2, 200);
  const sides = s.both ? (oneSide() ? [[s.side, s.both[s.side]]] : [["master", s.both.master], ["mine", s.both.mine]]) : [["mine", shownPdf()]];
  let width = sides.length > 1 ? (avail - 20) / 2 : avail;
  if (big) width = Math.min(width, 820) * s.zoom;
  else {
    width = Math.min(width, SHEET);
    // the whole card within what the app shows without scrolling, the title and the buttons included
    if (host.most) width = Math.max(180, Math.min(width, (host.most - 72 - pad * 2 - 44) / (sides.find(([, p]) => p)?.[1].ratio ?? 1.294)));
  }
  const list = sides.map(([side, pdf]) => ({ side, pdf, which: pdf ? (big ? Array.from({ length: pdf.pages }, (_, i) => i + 1) : [Math.min(s.page, pdf.pages)]) : [] }));
  const key = JSON.stringify(list.map((x) => [x.side, x.which, idOf(x.pdf)]));
  const again = drawn?.key === key;
  const first = !drawn;
  const sheets = [];
  let k = 0;
  for (const x of list) for (const n of x.which) {
    const sheet = await drawPage(x.pdf, n, width, { into: again ? drawn.sheets[k++] : null, words: x.side === "mine", lands: first });
    if (run !== drawing) return;
    (x.sheets ??= []).push(sheet);
    sheets.push(sheet);
  }
  if (!again) {
    const board = el(first ? "div.board" : "div.board.swap", {}, list.map((x) => el(`section.col.${x.side}`, {},
      s.both && list.length > 1 && el("h2", {}, x.side === "mine" ? t.mine : t.master, el(`span.key.${x.side}`, {}, x.side === "mine" ? t.added : t.left)),
      x.sheets ?? el("p.note", {}, t.noMaster))));
    d.board.replaceWith(board);
    d.board = board;
  }
  drawn = { key, sheets };
  hideAsk();
  marks(!again);
}
const ids = new WeakMap();
let lastId = 0;
const idOf = (pdf) => { if (!pdf) return 0; if (!ids.has(pdf)) ids.set(pdf, ++lastId); return ids.get(pdf); };

function marks(sweep) {
  if (!drawn) return;
  const show = s.marks && !s.both && !s.old && live();
  const found = mark(show ? drawn.sheets : [], s.changes);
  if (!show) for (const old of d.board.querySelectorAll(".marks")) old.remove();
  d.board.classList.toggle("sweep", !!sweep && found.size > 0);
  light(s.on);
}
function light(index, scroll = false) {
  s.on = index;
  for (const m of d.board.querySelectorAll(".marks")) m.classList.toggle("on", m.dataset.change === String(index));
  for (const li of d.body.querySelectorAll(".change")) li.classList.toggle("on", li.dataset.change === String(index));
  if (!scroll || index == null) return;
  const smooth = { behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" };
  (scroll === "page" ? d.board.querySelector(`.marks[data-change="${index}"] i`) : d.body.querySelector(`.change[data-change="${index}"]`))?.scrollIntoView(smooth);
}
function turn(by) { s.page += by; frame(); pages(); }

const STEPS = [.5, .67, .8, 1, 1.25, 1.5, 2, 2.5, 3];
let redraw;
// at: the point to keep still, a pinch's; else the middle of what's shown
function zoomTo(z, at) {
  const next = Math.min(3, Math.max(.5, Math.round((z ?? s.zoom) * 100) / 100));
  if (next === s.zoom || !drawn) return;
  const g = d.ground, box = g.getBoundingClientRect(), x = at ? at.x - box.left : g.clientWidth / 2, y = at ? at.y - box.top : g.clientHeight / 2;
  const fx = (g.scrollLeft + x) / g.scrollWidth, fy = (g.scrollTop + y) / g.scrollHeight, by = next / s.zoom;
  s.zoom = next;
  // at once, a little soft; then drawn again, sharp
  for (const sheet of drawn.sheets) {
    sheet.style.width = `${parseFloat(sheet.style.width) * by}px`;
    sheet.style.setProperty("--total-scale-factor", String(parseFloat(sheet.style.getPropertyValue("--total-scale-factor")) * by));
  }
  g.scrollLeft = fx * g.scrollWidth - x;
  g.scrollTop = fy * g.scrollHeight - y;
  frame();
  clearTimeout(redraw);
  redraw = setTimeout(pages, 240);
}
function gestures() {
  d.ground.addEventListener("wheel", (e) => {
    if (!host.big || (!e.ctrlKey && !e.metaKey)) return; // a trackpad's pinch comes as ctrl+wheel
    e.preventDefault();
    zoomTo(s.zoom * Math.exp(-Math.max(-50, Math.min(50, e.deltaY)) * .005), { x: e.clientX, y: e.clientY });
  }, { passive: false });
  let from = 1;
  d.ground.addEventListener("gesturestart", (e) => { e.preventDefault(); from = s.zoom; });
  d.ground.addEventListener("gesturechange", (e) => { e.preventDefault(); if (host.big) zoomTo(from * e.scale, { x: e.clientX, y: e.clientY }); });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!d.ask.hidden) hideAsk();
    else if (root.classList.contains("grown")) host.fill(false);
  });
}

// a tap on a marked line opens it in the panel; anywhere else on the page, in the chat, opens the whole screen
function tapped(e) {
  if (getSelection()?.toString().trim() || !e.target.closest(".sheet") || !drawn) return;
  const hit = [...d.board.querySelectorAll(".marks i")].find((i) => { const r = i.getBoundingClientRect(); return e.clientX >= r.left - 2 && e.clientX <= r.right + 2 && e.clientY >= r.top - 2 && e.clientY <= r.bottom + 2; });
  const index = hit ? Number(hit.parentElement.dataset.change) : null;
  if (!host.big) { s.on = index; if (live()) s.tab = "changes"; return host.fill(true); }
  if (index == null) return light(null);
  if (s.tab !== "changes") { s.tab = "changes"; panel(); }
  light(index, "panel");
}

// ---- the panel ----
function panel() {
  if (!host.big || !live()) return;
  const tabs = [["changes", t.changes, s.changes.length], ["look", t.look], ["versions", t.versions]];
  d.tabs.replaceChildren(...tabs.map(([k, name, n]) => el("button", { role: "tab", "aria-selected": String(s.tab === k), onclick: () => { if (s.tab === k) return; if (s.old) leaveOld(); s.tab = k; s.failed = null; panel(); } }, name, n ? el("span.n", {}, String(n)) : null)));
  d.body.replaceChildren(...{ changes: changesTab, look: lookTab, versions: versionsTab }[s.tab]().filter(Boolean));
  if (s.failed) d.body.append(el("p.fails", { role: "alert" }, s.failed));
  d.body.dataset.tab = s.tab;
  light(s.on);
}
// one thing at a time: what it does, with the page dimmed and the reason said when it fails
async function doing(work) {
  s.busy++; s.failed = null; frame();
  try { return await work(); }
  catch (e) { s.failed = why(e); say(s.failed); }
  finally { await lifted; s.busy--; frame(); panel(); }
}
const placeOf = (w) => ({ headline: t.headline, summary: t.summary, skills: t.skills })[w] ?? w;

function changesTab() {
  const compare = el("button.btn.quiet.wide", { onclick: () => (s.both ? alone() : besideMaster()), disabled: !!s.busy }, s.both ? t.alone : t.beside);
  if (!s.changes.length) return [el("p.none.muted", {}, t.noChanges), compare];
  const groups = [];
  s.changes.forEach((c, index) => {
    const name = c.entry == null && c.kind === "left_out" && !["headline", "summary", "skills"].includes(c.where) ? t.left : placeOf(c.where);
    if (groups.at(-1)?.name !== name) groups.push({ name, items: [] });
    groups.at(-1).items.push([c, index]);
  });
  return [
    el("label.check", {}, el("input", { type: "checkbox", checked: s.marks, disabled: !!s.both, onchange: (e) => { s.marks = e.target.checked; marks(true); } }), el("span", {}, t.marks)),
    ...groups.map((g) => el("section.group", {}, el("h2", {}, g.name), el("ul", {}, g.items.map(([c, index]) => changeRow(c, index))))),
    compare,
  ];
}
function changeRow(c, index) {
  const whole = c.kind === "left_out" && c.entry == null && !["headline", "summary", "skills"].includes(c.where);
  const words = c.kind === "rewritten" ? wordDiff(c.before, c.after).map(([kind, w]) => (kind === "same" ? w.join(" ") : el(kind === "gone" ? "del" : "ins", {}, w.join(" ")))).flatMap((x) => [x, " "])
    : whole ? [el("strong", {}, c.where)] : [el(c.kind === "added" ? "ins" : "del", {}, c.after ?? c.before)];
  const row = el("li.change", { "data-change": index, onmouseenter: () => light(index), onmouseleave: () => light(null), onclick: () => light(index, "page") },
    el("p", {}, words),
    c.where === "skills" ? null : el("button.btn.quiet.small", { disabled: !!s.busy, onclick: (e) => { e.stopPropagation(); undo(c, row); } }, icon("undo"), c.kind === "left_out" ? t.putBack : t.undo));
  return row;
}
let settle;
async function undo(change, row) {
  row.classList.add("going");
  await doing(async () => {
    try {
      const { data } = await host.call("undo_resume_change", { resume_id: s.card.resume_id, base_version: s.card.version, change });
      s.card.version = data.version;
      s.changes = data.changes;
      s.versions = null;
    } catch (e) { row.classList.remove("going"); throw e; }
  });
  if (s.failed) return;
  host.tell(t.told.undid(s.card, s.card.version));
  marks(false);
  // several undone in a row are typeset once
  clearTimeout(settle);
  settle = setTimeout(() => doing(reload), 700);
}
async function reload() {
  const out = await host.call("get_resume_pdf", { resume_id: s.card.resume_id });
  await keep(out.data, out.meta);
}
async function besideMaster() {
  await doing(async () => {
    const { data, meta } = await host.call("compare_with_master", { resume_id: s.card.resume_id });
    s.both = { mine: await openPdf(meta["rayume/pdf"]), master: meta["rayume/master_pdf"] ? await openPdf(meta["rayume/master_pdf"]) : null };
    s.card = { ...s.card, url: data.resume.url };
    s.zoom = 1;
  });
  frame(); pages();
}
function alone() {
  s.both = null;
  if (s.pdf && !s.plainMissing) { frame(); panel(); return pages(); }
  s.plainMissing = false; // opened on the comparison: the page without marks was never here
  doing(reload);
}

function lookTab() {
  const pick = (s.pick ??= lookOf(s.card));
  const set = (k, v) => { s.pick = { ...s.pick, [k]: v }; s.failed = null; panel(); tryLook(); };
  const ours = s.looks.some((x) => x.slug === pick.template);
  const group = (key, name, options) => el("fieldset", { disabled: !ours }, el("legend", {}, name), el("div.chips", {}, [[null, t.own], ...options].map(([value, label]) => {
    const on = (pick[key] ?? null) === value;
    return el("button.chip", { "aria-pressed": String(on), onclick: () => !on && set(key, value) }, label);
  })));
  const changed = !sameLook(pick, lookOf(s.card));
  return [
    el("div.looks", { role: "group", "aria-label": t.template }, s.looks.map((x) => el("button.lookcard", { "aria-pressed": String(x.slug === pick.template), onclick: () => x.slug !== pick.template && set("template", x.slug) },
      el("span.thumb", {}, x.picture && el("img", { src: x.picture, alt: "", loading: "lazy", onerror: (e) => e.target.remove() })), el("span.cut", {}, x.name)))),
    ours ? null : el("p.muted.tip", {}, t.fixed),
    group("font", t.font, FONTS), group("size", t.size, SIZES), group("margin", t.margin, [["narrow", t.narrow], ["wide", t.wide]]),
    el("div.keepbar", { hidden: !changed }, el("button.btn.main", { disabled: !s.tried || !!s.busy, onclick: keepLook }, t.keep), el("button.btn.plain", { onclick: dropLook }, t.back)),
  ];
}
let trying, tries = 0;
function tryLook() {
  clearTimeout(trying);
  const turn = ++tries, pick = s.pick;
  if (sameLook(pick, lookOf(s.card))) { s.tried = null; frame(); return pages(); }
  if (s.both) s.both = null;
  trying = setTimeout(() => doing(async () => {
    const { meta } = await host.call("preview_resume_look", { resume_id: s.card.resume_id, ...pick });
    if (turn !== tries) return;
    const b64 = meta["rayume/pdf"], pdf = await openPdf(b64);
    if (turn !== tries) return;
    s.tried = { pdf, b64 };
    s.page = Math.min(s.page, pdf.pages);
    await pages();
  }), 350);
}
function dropLook() { tries++; clearTimeout(trying); s.pick = null; s.tried = null; s.failed = null; frame(); panel(); pages(); }
async function keepLook() {
  await doing(async () => {
    const { data } = await host.call("save_resume_look", { resume_id: s.card.resume_id, ...s.pick });
    const { template, ...setup } = s.pick;
    Object.assign(s, { card: { ...s.card, version: data.version, template, setup, fills: true }, pdf: s.tried.pdf, b64: s.tried.b64, tried: null, pick: null, versions: null });
  });
  if (s.failed) return;
  host.tell(t.told.look(s.card));
  // the same page is on screen already; this brings the new version's own link
  host.call("get_resume_pdf", { resume_id: s.card.resume_id }).then(({ data }) => { s.card = { ...s.card, url: data.url, pages: data.pages }; }).catch(() => {});
}

function versionsTab() {
  if (!s.versions) {
    host.call("list_resume_versions", { resume_id: s.card.resume_id })
      .then(({ data }) => { s.versions = data.result ?? data; }, (e) => { s.versions = []; s.failed = why(e); }).then(() => lifted).then(panel);
    return [el("ul.versions", { "aria-hidden": "true" }, [1, 2, 3].map(() => el("li.bone")))];
  }
  const shown = s.old?.version ?? s.card.version;
  return [el("ul.versions", {}, s.versions.map((v) => el("li", {}, el("button", { "aria-pressed": String(v.version === shown), disabled: !!s.busy, onclick: () => (v.version === s.card.version ? s.old && leaveOld() : lookAt(v.version)) },
    el("span", {}, t.version(v.version)), v.version === s.card.version ? el("span.pill.offer.bare", {}, t.now) : null, el("time.muted", {}, stamp(v.created_at))))))];
}
const stamp = (iso) => { const key = dayKey(new Date(iso)); return `${ago(key)}, ${clock({ starts_at: iso })}`; };
async function lookAt(version) {
  await doing(async () => {
    const { data, meta } = await host.call("get_resume_pdf", { resume_id: s.card.resume_id, version });
    s.old = { version, card: data, b64: meta["rayume/pdf"], pdf: await openPdf(meta["rayume/pdf"]) };
    s.both = null; s.tried = null; s.pick = null;
    await pages();
  });
}
function leaveOld() { s.old = null; frame(); panel(); pages(); }
async function bringBack() {
  await doing(async () => {
    const { data } = await host.call("restore_resume_version", { resume_id: s.card.resume_id, version: s.old.version });
    s.card.version = data.version;
    s.old = null; s.versions = null;
    await reload();
    host.tell(t.told.restored(s.card));
  });
}

// ---- a selected line: the chat is told what it is, and two asks are a tap away ----
let asking, chosen = "", lines = "";
function hideAsk() { d.ask.hidden = true; chosen = ""; }
function selection() {
  const sel = getSelection(), text = sel?.toString().replace(/\s+/g, " ").trim().slice(0, 600);
  if (!text || !live() || s.old || !sel.rangeCount || !d.board.contains(sel.anchorNode)) return hideAsk();
  if (text !== chosen) host.tell(t.told.selected(s.card, text));
  chosen = text;
  // a word is enough to point at a line, but the ask is about the whole line
  const range = sel.getRangeAt(0);
  lines = [...d.board.querySelectorAll(".textLayer span")].filter((x) => !x.childElementCount && range.intersectsNode(x)).map((x) => x.textContent).join(" ").replace(/\s+/g, " ").replace(/^[\s•▪–-]+/, "").trim().slice(0, 900) || text;
  const send = (what) => () => { host.message(t.request(s.card, lines, what)); getSelection().removeAllRanges(); hideAsk(); say(t.asked); };
  d.ask.replaceChildren(el("button.btn.small", { onclick: send(t.doRewrite) }, t.rewrite), el("button.btn.small", { onclick: send(t.doShorten) }, t.shorten));
  d.ask.hidden = false;
  const r = range.getBoundingClientRect(), box = app.getBoundingClientRect(), w = d.ask.offsetWidth, h = d.ask.offsetHeight;
  d.ask.style.left = `${Math.max(8, Math.min(r.left - box.left + r.width / 2 - w / 2, box.width - w - 8))}px`;
  d.ask.style.top = `${Math.max(8, Math.min(r.bottom - box.top + 8, box.height - h - 8))}px`;
}

// ---- answers ----
async function keep(data, meta) {
  const both = !!data.resume;
  s.card = both ? data.resume : data;
  s.b64 = meta?.["rayume/pdf"] ?? null;
  if (meta?.["rayume/changes"]) s.changes = meta["rayume/changes"];
  if (meta?.["rayume/looks"]) s.looks = meta["rayume/looks"];
  if (!s.b64) return void broken(t.errors.render_failed);
  const pdf = await openPdf(s.b64);
  if (both) { s.both = { mine: pdf, master: meta["rayume/master_pdf"] ? await openPdf(meta["rayume/master_pdf"]) : null }; s.plainMissing = true; }
  else s.pdf = pdf;
  s.page = Math.min(s.page, pdf.pages);
  frame();
  await pages();
}
function broken(text) {
  d.board.replaceChildren(el("div.note", { role: "alert" }, el("p", {}, text), s.card?.url && el("button.btn.quiet", { onclick: () => host.open(s.card.url) }, t.downloadPdf)));
  drawn = null;
  if (!s.card) d.foot.hidden = true;
}
draw = async (result) => {
  if (result.isError || !result.structuredContent) return broken(why(result.content?.[0]?.text ?? ""));
  Object.assign(s, { both: null, old: null, tried: null, pick: null, versions: null, page: 1, changes: [], failed: null, on: null });
  try { await keep(result.structuredContent, result._meta); panel(); }
  catch (e) { console.error("rayume:", e); broken(t.errors.render_failed); }
};
host.onshape = () => { s.zoom = 1; frame(); panel(); if (s.card) pages().then(() => s.on != null && light(s.on, "panel")); };
onspeak = () => { if (d.foot) { frame(); panel(); } };

build();
gestures();
d.big.hidden = d.panel.hidden = d.zoom.hidden = d.sides.hidden = true;
const waitingPage = () => d.board.replaceChildren(el("section.col", {}, settingPage(Math.min(Math.max(app.clientWidth - 48, 200), SHEET))));
waitingPage();
d.foot.replaceChildren(el("div.name", {}, el("i.bone", { style: "width:52%" }), el("i.bone", { style: "width:34%" })));
document.addEventListener("selectionchange", () => { clearTimeout(asking); asking = setTimeout(selection, 260); });
let seenWidth = innerWidth;
addEventListener("resize", () => { if (Math.abs(innerWidth - seenWidth) < 12) return; seenWidth = innerWidth; clearTimeout(redraw); redraw = setTimeout(async () => { await lifted; if (s.card) { frame(); pages(); } else waitingPage(); }, 160); });
start();

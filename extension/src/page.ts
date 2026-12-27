import type { Command, FitReply, PageReply } from "./state";

// The content script on the job sites in the manifest: a "Tailor with Rayume" pill on a job page. It reads nothing
// itself: it asks the worker, which runs capture() in this tab as the popup does and answers with the pill's words,
// or null (no job, or Settings → Extension turned the pill off). A click only opens Rayume on this tab; saving and
// tailoring still wait for the user on the job card (docs/security/README.md, prompt injection, defence 5).
// No imports: it ships as a plain script, so the worker sends the words and the mark.

let shown: HTMLElement | undefined;
let words: Text | undefined; // the pill's label, which gains the fit score once the worker has it
let scores: Record<string, number> = {}; // this account's cached scores by LinkedIn job id, for the list's badges
let fitName = "";
let seen = "";
let timer: ReturnType<typeof setInterval> | undefined;
// After the extension is reloaded or updated, Chrome leaves this copy running in tabs that were already open, cut off
// from the worker (chrome.runtime.id is gone). It then takes its pill and its timer away instead of throwing
// "Extension context invalidated"; the page's next load brings the new copy.
async function ask(command: Command): Promise<unknown> {
  if (!chrome.runtime?.id) {
    clearInterval(timer);
    shown?.remove();
    document.querySelectorAll("rayume-fit").forEach((b) => b.remove());
    return null;
  }
  return chrome.runtime.sendMessage(command);
}

// LinkedIn changes the job without loading a page, and its job pane lands after the URL: check each new URL a few times
async function check() {
  badges();
  if (location.href === seen) return;
  const url = (seen = location.href);
  shown?.remove();
  shown = undefined;
  for (const wait of [300, 1500, 4000]) {
    await new Promise((r) => setTimeout(r, wait));
    if (location.href !== url) return;
    const reply = (await ask({ type: "page" }).catch(() => null)) as PageReply;
    if (reply) return fit(show(reply));
  }
}

// The open job's fit score, on the pill ("82/100 · Tailor with Rayume"). The worker scores only the job this tab
// shows (LinkedIn only), never another one in the list; null means no score (signed out, failed, not LinkedIn).
async function fit(pill: HTMLElement) {
  const reply = (await ask({ type: "fit" }).catch(() => null)) as FitReply;
  scores = reply?.scores ?? {};
  // drawn again from these: the account may have changed since the last ones
  document.querySelectorAll("rayume-fit").forEach((b) => b.remove());
  if (!reply) return;
  fitName = reply.name;
  if (reply.score !== null && shown === pill && words) words.data = `${reply.score}/100 · ${words.data}`;
  badges();
}

// LinkedIn's job list: the card of each job with a cached score gets an "82/100" badge. These selectors are the only
// place that knows LinkedIn's list markup (signed-in search and collections; checked against a fixture, not live): a
// card they miss gets no badge and the page is left alone. LinkedIn re-renders the list, so this runs every second.
function cardsOf(id: string): Element[] {
  // LinkedIn's jobs search (2026): each card is a div[role=button] keyed "job-card-component-ref-<id>" (an inner div
  // repeats the key: only the outer one, the card's box, gets a badge); older layouts carry the id as data attributes
  for (const selector of [`[role="button"][componentkey="job-card-component-ref-${id}"]`, `[data-occludable-job-id="${id}"]`, `[data-job-id="${id}"]`]) {
    const found = document.querySelectorAll(selector);
    if (found.length) return [...found];
  }
  return [...document.querySelectorAll(`li a[href*="currentJobId=${id}"]`)].map((a) => a.closest("li")!);
}
function badges() {
  for (const [id, score] of Object.entries(scores)) {
    if (!/^[0-9]+$/.test(id)) continue; // ids go into selectors
    for (const card of cardsOf(id)) {
      if (card.querySelector(":scope > rayume-fit")) continue;
      const host = document.createElement("rayume-fit");
      // the card's bottom right corner: a static card becomes the box it's placed in
      host.style.cssText = "position:absolute;right:12px;bottom:10px;z-index:1;pointer-events:none";
      if (getComputedStyle(card).position === "static") (card as HTMLElement).style.position = "relative";
      const root = host.attachShadow({ mode: "closed" });
      const style = document.createElement("style");
      // the site's small fit mark (frontend/app/[lang]/fit.tsx), on white with a hairline
      style.textContent = `
        .fit { all: initial; display: grid; gap: 4px; padding: 5px 8px; border-radius: 8px; background: #fff; color: #0C0E14;
          box-shadow: 0 0 0 1px rgb(12 14 20 / .12); font: 500 14px/1 ui-sans-serif, system-ui, sans-serif; font-variant-numeric: tabular-nums; }
        small { font-size: 12px; font-weight: 400; color: rgb(12 14 20 / .65); }
        .ruler { display: flex; align-items: end; justify-content: space-between; width: 42px; height: 8px; }
        i { width: 2px; height: 40%; background: rgb(12 14 20 / .2); }
        .on { height: 70%; background: #271BF4; }
        .at { height: 100%; }`;
      const badge = document.createElement("span");
      badge.className = "fit";
      const number = document.createElement("span");
      const of = document.createElement("small");
      of.textContent = "/100";
      number.append(String(score), of);
      const ruler = document.createElement("span");
      ruler.className = "ruler";
      const on = score > 0 ? Math.max(1, Math.round((score / 100) * 11)) : 0;
      for (let n = 1; n <= 11; n++) ruler.append(Object.assign(document.createElement("i"), { className: n > on ? "" : n === on ? "on at" : "on" }));
      badge.append(number, ruler);
      badge.title = fitName;
      badge.setAttribute("role", "img"); // read as one thing, with what the number is
      badge.setAttribute("aria-label", `${fitName}: ${score}/100`);
      root.append(style, badge);
      card.append(host);
    }
  }
}

function show({ label, panel, mark }: NonNullable<PageReply>) {
  const host = document.createElement("rayume-pill");
  // closed: the page's scripts and styles can't reach in, and ours can't leak out
  const root = host.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  // the site's primary button (docs/design/SYSTEM.md): accent-deep, white text, the float shadow, a lift on hover
  style.textContent = `
    button { all: initial; position: fixed; right: 24px; bottom: 24px; z-index: 2147483647; display: inline-flex;
      align-items: center; gap: 8px; min-height: 44px; padding: 0 20px 0 16px; border-radius: 999px; cursor: pointer;
      background: #271BF4; color: #fff; font: 500 15px/1 ui-sans-serif, system-ui, sans-serif;
      box-shadow: inset 0 1px 0 rgb(255 255 255 / .22), 0 0 0 1px rgb(12 14 20 / .08), 0 20px 48px -20px rgb(12 14 20 / .45);
      transition: transform .2s ease-out, opacity .2s ease-out; }
    button:hover { background: #3328f4; transform: translateY(-1px); }
    button:active { transform: scale(.98); }
    button:focus-visible { outline: 2px solid #180BEA; outline-offset: 2px; }
    svg { width: auto; height: 18px; }
    @starting-style { button { opacity: 0; transform: translateY(8px); } }
    @media (prefers-reduced-motion: reduce) { button { transition: none; } }`;
  const button = document.createElement("button");
  button.type = "button";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 182 243");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", mark);
  path.setAttribute("fill", "currentColor");
  path.setAttribute("fill-rule", "evenodd");
  svg.append(path);
  words = document.createTextNode(label);
  button.append(svg, words);
  // a user gesture: the worker opens the side panel or the popup straight away
  button.addEventListener("click", () => void ask({ type: "open", panel }).catch(() => undefined));
  root.append(style, button);
  document.documentElement.append(host);
  shown = host;
  return host;
}

void check();
timer = setInterval(check, 1000);

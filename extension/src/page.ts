import type { Command, PageReply } from "./state";

// The content script on the job sites in the manifest: a "Tailor with Rayume" pill on a job page. It reads nothing
// itself: it asks the worker, which runs capture() in this tab as the popup does and answers with the pill's words,
// or null (no job, or Settings → Extension turned the pill off). A click only opens Rayume on this tab; saving and
// tailoring still wait for the user on the job card (docs/security/README.md, prompt injection, defence 5).
// No imports: it ships as a plain script, so the worker sends the words and the mark.

let shown: HTMLElement | undefined;
let seen = "";
let timer: ReturnType<typeof setInterval> | undefined;
// After the extension is reloaded or updated, Chrome leaves this copy running in tabs that were already open, cut off
// from the worker (chrome.runtime.id is gone). It then takes its pill and its timer away instead of throwing
// "Extension context invalidated"; the page's next load brings the new copy.
async function ask(command: Command): Promise<unknown> {
  if (!chrome.runtime?.id) {
    clearInterval(timer);
    shown?.remove();
    return null;
  }
  return chrome.runtime.sendMessage(command);
}

// LinkedIn changes the job without loading a page, and its job pane lands after the URL: check each new URL a few times
async function check() {
  if (location.href === seen) return;
  const url = (seen = location.href);
  shown?.remove();
  shown = undefined;
  for (const wait of [300, 1500, 4000]) {
    await new Promise((r) => setTimeout(r, wait));
    if (location.href !== url) return;
    const reply = (await ask({ type: "page" }).catch(() => null)) as PageReply;
    if (reply) return show(reply);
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
      box-shadow: inset 0 1px 0 rgb(255 255 255 / .22), 0 0 0 1px rgb(22 27 34 / .08), 0 20px 48px -20px rgb(22 27 34 / .45);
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
  button.append(svg, label);
  // a user gesture: the worker opens the side panel or the popup straight away
  button.addEventListener("click", () => void ask({ type: "open", panel }).catch(() => undefined));
  root.append(style, button);
  document.documentElement.append(host);
  shown = host;
}

void check();
timer = setInterval(check, 1000);

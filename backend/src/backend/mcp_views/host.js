// ---- the app that draws this: MCP Apps (JSON-RPC over postMessage) in Claude and others, window.openai in ChatGPT ----
const root = document.documentElement;
const app = document.getElementById("app");

// el("button.btn.main", { onclick }, "Save"): a node, never HTML, since titles, companies and notes are other people's text
function el(what, props, ...kids) {
  const [tag, ...classes] = what.split(".");
  const node = document.createElement(tag || "div");
  if (classes.length) node.className = classes.join(" ");
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else if (k === "style") node.style.cssText = v;
    else if (k in node && typeof v !== "string") node[k] = v;
    else node.setAttribute(k, v === true ? "" : v);
  }
  node.append(...kids.flat(9).filter((k) => k != null && k !== false));
  return node;
}
const ICONS = {
  down: "M12 4v11m0 0 4.5-4.5M12 15l-4.5-4.5M5 19.5h14", grow: "M14 4.5h5.5V10M10 19.5H4.5V14M19.5 4.5 13.5 10.5M4.5 19.5l6-6", shut: "M6 6l12 12M18 6 6 18",
  plus: "M12 5.5v13M5.5 12h13", minus: "M5.5 12h13", next: "M9.5 5.5 16 12l-6.5 6.5", prev: "M14.5 5.5 8 12l6.5 6.5", out: "M9 5.5H5.5v13h13V15M13 5h6v6M19 5l-8.5 8.5",
  check: "M5 12.5 10 17.5 19.5 7", calendar: "M5 7.5h14v12H5zM5 11h14M8.5 4.5v4M15.5 4.5v4", mail: "M4 6.5h16v11.5H4zM4.5 7l7.5 6 7.5-6", page: "M7 4h7l4 4v12H7zM14 4v4h4", undo: "M8.5 5 4.5 9l4 4M4.5 9H14a5.5 5.5 0 0 1 0 11h-4",
};
function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("ico");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", ICONS[name]);
  svg.append(path);
  return svg;
}
// a redraw in the middle of a press takes the button away, and the click with it: what comes back waits for the finger to lift
let lifted = null;
addEventListener("pointerdown", () => {
  lifted = new Promise((go) => {
    for (const end of ["pointerup", "pointercancel"]) addEventListener(end, () => setTimeout(go, 30), { once: true, capture: true });
    setTimeout(go, 1500);
  });
}, true);
const say = (text) => { document.getElementById("said").textContent = text; };

const openai = window.openai;
let bridge = false; // the host answered ui/initialize
let nextId = 1;
const waiting = new Map();
const post = (msg) => window.parent.postMessage({ jsonrpc: "2.0", ...msg }, "*");
const ask = (method, params) => new Promise((resolve, reject) => {
  const id = nextId++;
  waiting.set(id, { resolve, reject });
  post({ id, method, params });
});

const host = {
  lang: "en", zone: undefined, mode: "inline", modes: null, most: null, can: {},
  // a tool's answer; an error is thrown with its code, which words.js knows how to say
  async call(name, args) {
    let out = null;
    if (bridge || !openai?.callTool) out = await ask("tools/call", { name, arguments: args });
    else out = await openai.callTool(name, args);
    if (out?.isError) throw new Error(out.content?.[0]?.text || name);
    return { data: out?.structuredContent, meta: out?._meta ?? out?.meta ?? {} };
  },
  // a message in the chat, as the user's own
  message(text) {
    if (!bridge && openai?.sendFollowUpMessage) return openai.sendFollowUpMessage({ prompt: text });
    return ask("ui/message", { role: "user", content: [{ type: "text", text }] }).catch(() => openai?.sendFollowUpMessage?.({ prompt: text }));
  },
  // what the model should know the next time the user writes; each one replaces the last
  tell(text) {
    if (!bridge && openai?.setWidgetState) return openai.setWidgetState({ note: text });
    return ask("ui/update-model-context", { content: [{ type: "text", text }] }).catch(() => {});
  },
  open(url) {
    if (!bridge && openai?.openExternal) return openai.openExternal({ href: url });
    return ask("ui/open-link", { url }).catch(() => window.open(url, "_blank", "noopener"));
  },
  // a file for the user: true when the app took it
  async save(name, mimeType, content) {
    if (!bridge) return false;
    const file = ask("ui/download-file", { contents: [{ type: "resource", resource: { uri: `file:///${encodeURIComponent(name)}`, mimeType, ...content } }] });
    // an app that doesn't know the request may never answer it
    const late = new Promise((_, no) => { if (!host.can.downloadFile) setTimeout(no, 3000); });
    try { return !(await Promise.race([file, late]))?.isError; } catch { return false; }
  },
  get canFill() { return !host.modes || host.modes.includes("fullscreen"); },
  // the whole screen, or as much of it as the app gives: without a full screen, the card grows in the chat
  async fill(on) {
    let mode = "inline";
    try {
      if (host.canFill) {
        const out = bridge || !openai?.requestDisplayMode ? await ask("ui/request-display-mode", { mode: on ? "fullscreen" : "inline" }) : await openai.requestDisplayMode({ mode: on ? "fullscreen" : "inline" });
        mode = out?.mode ?? (on ? "fullscreen" : "inline");
      }
    } catch { mode = "inline"; }
    host.shape(mode, on && mode !== "fullscreen");
  },
  shape(mode, grown = false) {
    const was = host.big;
    host.mode = mode;
    host.big = mode === "fullscreen" || grown;
    root.classList.toggle("full", mode === "fullscreen");
    root.classList.toggle("grown", grown);
    if (was !== host.big) host.onshape?.(host.big);
  },
};

function context(c) {
  if (!c) return;
  if (c.theme) root.dataset.theme = c.theme;
  if (c.locale) host.locale = c.locale;
  if (c.timeZone) host.zone = c.timeZone;
  if (c.availableDisplayModes) host.modes = c.availableDisplayModes;
  const box = c.containerDimensions;
  if (box) {
    host.most = box.maxHeight ?? box.height ?? null;
    if (host.most) root.style.setProperty("--most", `${host.most}px`);
  }
  const safe = c.safeAreaInsets ?? c.safeArea?.insets;
  if (safe) for (const side of ["top", "right", "bottom", "left"]) root.style.setProperty(`--${side}`, `${safe[side] ?? 0}px`);
  if (c.displayMode && c.displayMode !== host.mode) host.shape(c.displayMode);
  if (c.locale && !host.settled) speak(c.locale);
}

// draw(result): a tool's result. wait(): it's on its way
let draw = () => {}, wait = () => {};
function take(result) {
  if (!result) return;
  const lang = result._meta?.["rayume/language"];
  if (lang) { host.settled = true; speak(lang); } // the account's own language, before the app's
  app.setAttribute("aria-busy", "false");
  draw(result);
}
window.addEventListener("message", (e) => {
  if (e.source !== window.parent) return;
  const m = e.data;
  if (!m || m.jsonrpc !== "2.0") return;
  if (m.id !== undefined && waiting.has(m.id) && !m.method) {
    const { resolve, reject } = waiting.get(m.id);
    waiting.delete(m.id);
    return m.error ? reject(new Error(m.error.message ?? "failed")) : resolve(m.result);
  }
  if (m.method === "ui/notifications/tool-input") wait(m.params?.arguments ?? {});
  if (m.method === "ui/notifications/tool-result") take(m.params);
  if (m.method === "ui/notifications/tool-cancelled") take({ isError: true, content: [{ type: "text", text: "cancelled" }] });
  if (m.method === "ui/notifications/host-context-changed") context(m.params);
  if (m.method === "ui/resource-teardown" && m.id !== undefined) post({ id: m.id, result: {} });
});

// the frame takes the card's height; a full screen has its own
let sent = 0;
new ResizeObserver(() => {
  if (host.mode === "fullscreen") return;
  const height = Math.ceil(app.getBoundingClientRect().height);
  if (!height || height === sent) return;
  sent = height;
  post({ method: "ui/notifications/size-changed", params: { height } });
  openai?.notifyIntrinsicHeight?.(height);
}).observe(app);

function start() {
  root.dataset.theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  speak(navigator.language || "en");
  if (openai) {
    let seen = null; // set_globals comes for a new theme too: the first answer must not come back over what the user did
    const globals = () => {
      context({ theme: openai.theme, locale: openai.locale, displayMode: openai.displayMode, safeArea: openai.safeArea, containerDimensions: openai.maxHeight ? { maxHeight: openai.maxHeight } : undefined });
      if (openai.toolOutput && openai.toolOutput !== seen) {
        seen = openai.toolOutput;
        take({ structuredContent: openai.toolOutput, _meta: openai.toolResponseMetadata });
      }
    };
    window.addEventListener("openai:set_globals", globals);
    globals();
  }
  ask("ui/initialize", { appInfo: { name: "Rayume", version: "2.0.0" }, appCapabilities: { availableDisplayModes: ["inline", "fullscreen"] }, protocolVersion: "2026-01-26" })
    .then((r) => { bridge = true; host.can = r?.hostCapabilities ?? {}; context(r?.hostContext); post({ method: "ui/notifications/initialized", params: {} }); })
    .catch(() => {});
}

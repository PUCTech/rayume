import type { Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { api } from "./stack";

// An AI app that draws our MCP views (docs/backend/mcp.md), as Claude does: the view in a sandboxed frame that loads only
// what it declares, its calls sent on to the real server, and what it says to the chat kept for the test to read.
export type Chat = Awaited<ReturnType<typeof chat>>;
type Result = { isError?: boolean; content?: { text: string }[]; structuredContent?: Record<string, unknown>; _meta?: Record<string, unknown> };
type Host = { theme?: "light" | "dark"; locale?: string; maxHeight?: number; modes?: string[]; width?: number };

const CDN = "https://cdn.jsdelivr.net/";

/** A new account and a call to the MCP server as its app. */
export async function connect(user: { name: string; language?: "en" | "pt-BR" }) {
  const id = crypto.randomUUID().replaceAll("-", "").slice(0, 12);
  const post = async (path: string, body: object, token?: string) => {
    const res = await fetch(api + path, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
    return res.json();
  };
  const account = { email: `e2e-${id}@example.com`, username: `e2e${id}`, password: "correct-horse-battery" };
  const { access_token: session } = await post("/auth/register", { language: "en", ...user, ...account });
  const { token } = await post("/me/tokens", { name: "Claude" }, session);
  let n = 0;
  const rpc = async (method: string, params: object) => {
    const out = await post("/mcp", { jsonrpc: "2.0", id: ++n, method, params }, token);
    if (out.error) throw new Error(out.error.message);
    return out.result;
  };
  const call = async <T = Record<string, never>>(name: string, args: object = {}): Promise<T> => {
    const out: Result = await rpc("tools/call", { name, arguments: args });
    if (out.isError) throw new Error(out.content?.[0]?.text);
    return out.structuredContent as T;
  };
  return { rpc, call, session, account };
}

export async function chat(page: Page, { rpc }: { rpc: (method: string, params: object) => Promise<Result & { tools?: unknown[]; contents?: unknown[] }> }, host: Host = {}) {
  const said: { method: string; text: string }[] = [], calls: string[] = [], files: { uri: string; mimeType: string }[] = [], opened: string[] = [];
  // the CDN's files from node_modules: the tests don't depend on the network, and the versions can't drift apart
  await page.route(`${CDN}**`, async (route) => {
    const [, name, rest] = route.request().url().match(/npm\/(@?[^@]+)@[^/]+\/(.+)$/)!;
    const type = rest.endsWith("mjs") ? "text/javascript" : "font/woff2";
    await route.fulfill({ body: await readFile(`node_modules/${name}/${rest}`), contentType: type, headers: { "Access-Control-Allow-Origin": "*" } });
  });
  await page.exposeFunction("hostRequest", async (method: string, params: { name?: string; url?: string; content?: { text: string }[]; contents?: { resource: { uri: string; mimeType: string } }[] }) => {
    if (method === "tools/call") { calls.push(params.name!); return rpc(method, params); }
    if (method === "ui/open-link") opened.push(params.url!);
    else if (method === "ui/download-file") files.push(params.contents![0].resource);
    else said.push({ method, text: params.content?.[0]?.text ?? "" });
    return {};
  });
  // the chat and the view on origins of their own, as real apps have them
  let drawn = { html: "", csp: "" };
  await page.route("https://view.test/", (route) => route.fulfill({ body: drawn.html, contentType: "text/html; charset=utf-8", headers: { "Content-Security-Policy": drawn.csp } }));
  await page.route("https://chat.test/", (route) => route.fulfill({ contentType: "text/html; charset=utf-8", body: `<!doctype html><title>Chat</title><style>
    html { color-scheme: ${host.theme ?? "light"}; }
    body { margin: 0; background: ${host.theme === "dark" ? "#262624" : "#faf9f5"}; } #chat { max-width: ${host.width ?? 720}px; margin: 0 auto; padding: 20px 16px; }
    iframe { display: block; width: 100%; height: 40px; border: 0; } iframe.fullscreen { position: fixed; inset: 0; height: 100%; }</style><div id="chat"></div>` }));
  await page.goto("https://chat.test/");
  /** Calls a tool as the model would, and draws its view. */
  const show = async (tool: string, args: object = {}, { hold = false } = {}) => {
    const { tools } = await rpc("tools/list", {}) as { tools: { name: string; _meta: { ui: { resourceUri: string } } }[] };
    const { contents } = await rpc("resources/read", { uri: tools.find((x) => x.name === tool)!._meta.ui.resourceUri }) as { contents: { text: string; _meta: { ui: { csp: { resourceDomains: string[] } } } }[] };
    const from = contents[0]._meta.ui.csp.resourceDomains.join(" ");
    const csp = `default-src 'none'; script-src 'self' 'unsafe-inline' ${from}; style-src 'self' 'unsafe-inline' ${from}; img-src 'self' data: ${from}; font-src 'self' ${from}; media-src 'self' data: ${from}; connect-src 'none'; object-src 'none'; form-action 'none'`;
    drawn = { html: contents[0].text, csp };
    await page.evaluate(({ host, tool }) => {
      const chat = document.getElementById("chat")!, frame = document.createElement("iframe");
      const w = window as unknown as { hostRequest: (m: string, p: unknown) => Promise<unknown>; toView: (m: object) => void };
      const modes = host.modes ?? ["inline", "fullscreen"];
      const box = (mode: string) => (mode === "inline" ? { maxHeight: host.maxHeight ?? 6000 } : { height: innerHeight });
      w.toView = (m) => frame.contentWindow!.postMessage({ jsonrpc: "2.0", ...m }, "*");
      window.onmessage = async (e) => {
        const m = e.data;
        if (e.source !== frame.contentWindow || m?.jsonrpc !== "2.0") return;
        if (m.method === "ui/notifications/size-changed") { if (!frame.className) frame.style.height = `${Math.min(m.params.height, host.maxHeight ?? 6000)}px`; return; }
        if (m.id === undefined || !m.method) return;
        if (m.method === "ui/initialize") return w.toView({ id: m.id, result: { protocolVersion: "2026-01-26", hostInfo: { name: "test", version: "1" }, hostCapabilities: { downloadFile: {} }, hostContext: { theme: host.theme ?? "light", locale: host.locale ?? "en-US", displayMode: "inline", availableDisplayModes: modes, containerDimensions: box("inline"), toolInfo: { tool: { name: tool } } } } });
        if (m.method === "ui/request-display-mode") {
          const mode = modes.includes(m.params.mode) ? m.params.mode : "inline";
          frame.className = mode === "inline" ? "" : mode;
          if (frame.className) frame.style.height = "";
          w.toView({ method: "ui/notifications/host-context-changed", params: { displayMode: mode, containerDimensions: box(mode) } });
          return w.toView({ id: m.id, result: { mode } });
        }
        try { w.toView({ id: m.id, result: await w.hostRequest(m.method, m.params) }); } catch (err) { w.toView({ id: m.id, error: { code: -32000, message: String(err) } }); }
      };
      frame.title = tool;
      frame.setAttribute("sandbox", "allow-scripts");
      frame.src = "https://view.test/";
      chat.replaceChildren(frame);
      return new Promise((done) => { frame.onload = done; });
    }, { host, tool });
    await page.evaluate((a) => (window as unknown as { toView: (m: object) => void }).toView({ method: "ui/notifications/tool-input", params: { arguments: a } }), args);
    const answer = async () => {
      const result = await rpc("tools/call", { name: tool, arguments: args });
      await page.evaluate((r) => (window as unknown as { toView: (m: object) => void }).toView({ method: "ui/notifications/tool-result", params: r }), result);
    };
    if (!hold) await answer();
    return { view: page.frameLocator("iframe"), answer };
  };
  return { show, said, calls, files, opened, context: (params: object) => page.evaluate((p) => (window as unknown as { toView: (m: object) => void }).toView({ method: "ui/notifications/host-context-changed", params: p }), params) };
}

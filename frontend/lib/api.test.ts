import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// the API as renderPdf sees it: every call goes through auth.ts's authed, mocked here
const calls: string[] = [];
let status = "queued";
vi.mock("./auth", () => ({
  ApiError: class ApiError extends Error {
    constructor(readonly status: number, readonly detail?: unknown, readonly body?: object, readonly retryAfter?: number) {
      super(String(detail));
    }
  },
  authed: async (method: string, path: string) => {
    calls.push(`${method} ${path}`);
    return { status, url: status === "ok" ? "https://api.test/files/t" : null, error: null };
  },
}));
const { renderPdf, RENDER_TIMEOUT } = await import("./api");

beforeEach(() => {
  vi.useFakeTimers();
  calls.length = 0;
  status = "queued";
  vi.stubGlobal("fetch", async () => new Response("%PDF"));
  vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: () => "blob:pdf" }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("renderPdf", () => {
  it("shares one poll between callers asking for the same version", async () => {
    const a = renderPdf("r1", 1);
    const b = renderPdf("r1", 1);
    await vi.advanceTimersByTimeAsync(800);
    status = "ok";
    await vi.advanceTimersByTimeAsync(1200);
    await expect(Promise.all([a, b])).resolves.toEqual(["blob:pdf", "blob:pdf"]);
    expect(calls.filter((c) => c.startsWith("POST"))).toHaveLength(1);
  });

  it("gives up on a render nothing picks up, and stops polling", async () => {
    const pdf = renderPdf("r2", 1);
    const failed = expect(pdf).rejects.toMatchObject({ status: 504, detail: "render_timeout" });
    await vi.advanceTimersByTimeAsync(RENDER_TIMEOUT + 5_000);
    await failed;
    const made = calls.length;
    await vi.advanceTimersByTimeAsync(60_000);
    expect(calls.length).toBe(made); // no loop left behind
    // and a later ask starts a fresh poll instead of joining the dead one
    renderPdf("r2", 1).catch(() => {});
    await vi.advanceTimersByTimeAsync(0);
    expect(calls.length).toBe(made + 1);
  });
});

it("says when a used-up month starts again, in São Paulo", async () => {
  vi.useFakeTimers({ now: new Date("2027-01-01T01:00:00Z") }); // 22:00 on December 31 there
  const { say } = await import("./api");
  const { ApiError } = await import("./auth");
  const e = new ApiError(429, "plan_limit", undefined, 2 * 3600 + 1);
  expect(say(e, "en")).toMatch(/More on January\s1\./);
  expect(say(e, "pt-BR")).toMatch(/Mais em 1\sde\sjaneiro\./);
  expect(say(new ApiError(429, "chat_limit", undefined, 2 * 3600 + 1), "en")).toMatch(/chat messages\. More on January\s1\./);
  vi.useRealTimers();
});

it("tells a used-up day from a minute's wait", async () => {
  const { say } = await import("./api");
  const { ApiError } = await import("./auth");
  expect(say(new ApiError(429, "daily_limit"), "en")).toMatch(/today's AI/);
  expect(say(new ApiError(429, "daily_limit"), "pt-BR")).toMatch(/IA de hoje/);
  expect(say(new ApiError(429, "rate_limited"), "en")).toMatch(/Wait a minute/);
  expect(say(new ApiError(409, "too_many_jobs"), "en")).toMatch(/most an account keeps/);
  expect(say(new ApiError(409, "too_many_jobs"), "pt-BR")).toMatch(/máximo/);
  expect(say(new ApiError(409, "version_conflict"), "en")).toMatch(/another tab/);
  expect(say(new ApiError(429, "rate_limited"), "pt-BR")).toMatch(/Espere um minuto/);
});

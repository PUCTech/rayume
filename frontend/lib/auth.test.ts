import { afterEach, describe, expect, it, vi } from "vitest";
import { forgotPassword } from "./auth";

afterEach(() => vi.unstubAllGlobals());

describe("send", () => {
  // a queued render answers 202 with the render; dropping it crashed onboarding's last step
  it("returns a 202's body", async () => {
    vi.stubGlobal("fetch", async () => new Response('{"status":"queued"}', { status: 202 }));
    await expect(forgotPassword("a@b.co")).resolves.toEqual({ status: "queued" });
  });

  it("returns undefined for an empty 202 or a 204", async () => {
    vi.stubGlobal("fetch", async () => new Response("", { status: 202 }));
    await expect(forgotPassword("a@b.co")).resolves.toBeUndefined();
    vi.stubGlobal("fetch", async () => new Response(null, { status: 204 }));
    await expect(forgotPassword("a@b.co")).resolves.toBeUndefined();
  });
});

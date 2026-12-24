import { afterEach, describe, expect, it, vi } from "vitest";
import { forgotPassword, login, onSwitch } from "./auth";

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

describe("signing in", () => {
  it("drops what the tab holds of another account, and only of another", async () => {
    vi.stubGlobal("document", { documentElement: { toggleAttribute: () => {}, lang: "" } });
    const as = (public_id: string) => vi.stubGlobal("fetch", async () => Response.json({ access_token: "t", expires_in: 900, user: { public_id } }));
    const drop = vi.fn();
    onSwitch(drop);
    as("ana");
    await login("ana@b.co", "x");
    await login("ana@b.co", "x");
    expect(drop).not.toHaveBeenCalled();
    as("bia");
    await login("bia@b.co", "x");
    expect(drop).toHaveBeenCalledOnce();
  });
});

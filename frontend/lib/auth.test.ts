import { afterEach, describe, expect, it, vi } from "vitest";
import { cameFrom, forgotPassword, login, onSwitch } from "./auth";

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

describe("cameFrom", () => {
  const at = (redirect_to: string, referrer = "") => {
    vi.stubGlobal("window", { location: { hostname: "rayume.com", search: `?${new URLSearchParams({ redirect_to })}` } });
    vi.stubGlobal("document", { referrer });
    return cameFrom();
  };
  it("is the AI app's host for someone connecting one", () => {
    expect(at(`/connect?${new URLSearchParams({ client_id: "x", redirect_uri: "https://claude.ai/api/mcp/auth_callback" })}`, "https://rayume.com/")).toBe("claude.ai");
  });
  it("is the referrer's otherwise", () => {
    expect(at("/home", "https://www.google.com/search")).toBe("www.google.com");
    expect(at("/home", "https://rayume.com/")).toBeUndefined();
    expect(at("/connect?redirect_uri=nonsense")).toBeUndefined();
    expect(at("//evil.example/connect?redirect_uri=https://claude.ai", "")).toBeUndefined();
  });
});

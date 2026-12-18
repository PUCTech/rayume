import { describe, expect, it } from "vitest";
import { ApiError } from "../../../lib/auth";
import { badField, failure } from "./messages";

describe("failure", () => {
  it("says how long to wait from Retry-After", () => {
    expect(failure(new ApiError(429, "rate_limited", {}, 900))).toMatch(/in 15 minutes/);
    expect(failure(new ApiError(429, "rate_limited", {}, 3600))).toMatch(/in an hour/);
    expect(failure(new ApiError(429, "rate_limited", {}, 30))).toMatch(/in a minute/);
    expect(failure(new ApiError(429))).toMatch(/Wait a bit/);
  });

  it("tells a network failure from a server one", () => {
    expect(failure(new ApiError(0))).toMatch(/couldn't reach/);
    expect(failure(new TypeError())).toMatch(/couldn't reach/);
    expect(failure(new ApiError(500))).toMatch(/our side/);
  });
});

describe("badField", () => {
  const invalid = (field: string) => new ApiError(422, [{ loc: ["body", field], msg: "x" }]);

  it("names the field a 422 refused", () => {
    expect(badField(invalid("email"))?.[0]).toBe("email");
    expect(badField(invalid("username"))?.[1]).toMatch(/isn't available/);
  });

  it("ignores anything else", () => {
    expect(badField(invalid("language"))).toBeUndefined();
    expect(badField(new ApiError(422, "x"))).toBeUndefined();
    expect(badField(new ApiError(409, "email_taken"))).toBeUndefined();
  });
});

describe("in pt-BR", () => {
  it("says the same things in Portuguese", () => {
    expect(failure(new ApiError(429, "rate_limited", {}, 900), "pt-BR")).toMatch(/em 15 minutos/);
    expect(failure(new ApiError(0), "pt-BR")).toMatch(/Não conseguimos/);
    expect(badField(new ApiError(422, [{ loc: ["body", "username"] }]), "pt-BR")?.[1]).toMatch(/não está disponível/);
  });
});

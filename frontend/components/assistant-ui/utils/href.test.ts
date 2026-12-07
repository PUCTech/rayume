import { describe, expect, it } from "vitest";
import { hostOf, safeHref } from "./href";

describe("safeHref", () => {
  it("keeps http(s), mailto and relative links", () => {
    for (const u of ["https://a.com", "http://a.com/x", "mailto:a@b.c", "/jobs", "#top", "./x"]) expect(safeHref(u)).toBe(u);
  });

  it("drops anything that could run script", () => {
    for (const u of ["javascript:alert(1)", " JavaScript:alert(1)", "data:text/html,<script>", "vbscript:x", "", undefined])
      expect(safeHref(u)).toBeUndefined();
  });
});

describe("hostOf", () => {
  it("is the host without www., or undefined for unsafe links", () => {
    expect(hostOf("https://www.linkedin.com/jobs/1")).toBe("linkedin.com");
    expect(hostOf("javascript:alert(1)")).toBeUndefined();
  });
});

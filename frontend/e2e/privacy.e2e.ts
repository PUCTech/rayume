import { expect, test } from "@playwright/test";
import { onboard, open, signUp } from "./helpers";

test("someone else's resume is a 404, never their data", async ({ browser }) => {
  const owner = await browser.newPage();
  await onboard(owner);
  await open(owner, "/resumes");
  await owner.getByRole("link", { name: "Open My resume" }).click();
  await expect(owner).toHaveURL(/\/resumes\/[\w-]{12}$/);
  const theirs = owner.url();

  const stranger = await (await browser.newContext()).newPage();
  const res = stranger.waitForResponse((r) => r.request().method() === "GET" && r.url() === `http://localhost:8100/resumes/${theirs.split("/").pop()}`);
  await signUp(stranger);
  await open(stranger, theirs);
  expect((await res).status()).toBe(404);
  await expect(stranger.getByText("Software engineering intern")).toHaveCount(0);
});

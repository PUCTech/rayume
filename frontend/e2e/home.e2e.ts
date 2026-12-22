import { expect, test } from "@playwright/test";
import { onboard, open } from "./helpers";

test("what you tell Rayume on /home becomes a line on your resume", async ({ page }) => {
  await onboard(page);
  await open(page, "/home");
  const chat = page.getByRole("textbox");
  await chat.fill("made a dashboard in react");
  await chat.press("Enter");
  const line = page.getByRole("region", { name: "Your line" });
  await expect(line).toContainText("Built a dashboard in React");
  // the model couldn't tell where it happened, so nothing is picked: the user says
  await line.getByRole("button", { name: "Where does it go?" }).click();
  await page.getByRole("menuitemradio").first().click();
  // beside the chat, the resume is typeset again with it (the worker is faked here, so by what it's sent)
  const typeset = (has: boolean) => page.waitForRequest((r) => r.url().endsWith("/renders/live") && !!r.postData()?.includes("Built a dashboard in React") === has);
  const added = page.waitForRequest((r) => r.method() === "POST" && r.url().endsWith("/events"));
  await Promise.all([typeset(true), line.getByRole("button", { name: "Add to resume" }).click()]);
  // that the suggestion was kept, never its words
  expect((await added).postDataJSON()).toEqual({ name: "suggestion.added", suggestion: expect.any(String), edited: false });
  await expect(line.getByRole("status")).toContainText("Added to");
  // saved, not only drawn: a reload reads it from the API, and Undo takes it back out
  await Promise.all([typeset(true), open(page, "/home")]);
  await expect(page.getByRole("complementary", { name: "Your master resume" }).locator("canvas").first()).toBeVisible();
  await Promise.all([typeset(false), line.getByRole("button", { name: "Undo" }).click()]);
  await expect(line.getByRole("button", { name: "Add to resume" })).toBeVisible();
});

test("a CV sent to the chat adds its entries to the resume", async ({ page }) => {
  await onboard(page);
  await open(page, "/home");
  const count = () => page.getByRole("link", { name: /^Experience/ }).first().textContent();
  const before = await count();
  await page.locator('input[type="file"]').setInputFiles("public/resumes/jake.pdf");
  await page.getByRole("button", { name: "Import", exact: true }).click();
  await expect(page.getByText(/^Done\. I added \d+ entr/)).toBeVisible({ timeout: 15_000 });
  await expect.poll(count).not.toBe(before);
});

test("a past chat is kept in the account under its own name, is found by what was said, and can be deleted", async ({ page }) => {
  await onboard(page);
  await open(page, "/home");
  const chat = page.getByRole("textbox");
  await chat.fill("made a dashboard in react");
  await Promise.all([page.waitForResponse((r) => r.request().method() === "PUT" && r.url().includes("/chats/") && r.ok()), chat.press("Enter")]);
  await expect(page.getByRole("region", { name: "Your line" })).toBeVisible();
  await page.getByRole("button", { name: "New chat" }).click();
  await expect(page.getByRole("region", { name: "Your line" })).toHaveCount(0);
  // another tab has nothing of it: what opens comes from the API
  await page.evaluate(() => sessionStorage.clear());
  await open(page, "/home");
  const chats = page.getByRole("complementary", { name: "Chats" });
  await page.getByRole("button", { name: "Chats", exact: true }).click();
  const search = chats.getByRole("searchbox", { name: "Search chats" });
  await search.fill("kubernetes");
  await expect(chats.getByRole("status")).toContainText("No chat says");
  await search.fill("made dashboard");
  await chats.getByRole("button", { name: /^Dashboard in React/ }).click();
  await expect(page.getByRole("region", { name: "Your line" })).toContainText("Built a dashboard in React");
  await chats.getByRole("button", { name: "Delete Dashboard in React" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  // deleted while open, it closes too
  await expect(page.getByRole("region", { name: "Your line" })).toHaveCount(0);
});

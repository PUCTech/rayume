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

test("what a job needs next is on /home, and done from there", async ({ page }) => {
  await onboard(page);
  await open(page, "/jobs?save=1");
  const save = page.getByRole("dialog", { name: "Save a job" });
  await save.getByRole("textbox", { name: "Job title" }).fill("Frontend intern");
  await save.getByRole("textbox", { name: "Company" }).fill("Globex");
  await save.getByRole("textbox", { name: "Description" }).fill("We want React and TypeScript.");
  await save.getByRole("button", { name: "Save job" }).click();
  await expect(page.getByRole("button", { name: "Frontend intern", exact: true })).toBeVisible();
  await open(page, "/home");
  const next = page.getByRole("list", { name: "What to do next" });
  await expect(next.getByRole("listitem")).toHaveText(/no resume yet/);
  await next.getByRole("button", { name: "Tailor, Globex" }).click();
  await expect(page).toHaveURL(/\/resumes\/[\w-]{12}$/, { timeout: 30_000 });
  await open(page, "/home");
  await expect(next.getByRole("listitem")).toHaveText(/Resume ready to send/);
  await next.getByRole("button", { name: "I applied, Globex" }).click();
  await expect(next).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(next.getByRole("button", { name: "I applied, Globex" })).toBeVisible();
  await page.setViewportSize({ width: 360, height: 640 });
  await open(page, "/home");
  await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
  await page.getByRole("textbox").fill("made a dashboard in react");
  await page.getByRole("textbox").press("Enter");
  await expect(page.getByRole("region", { name: "Your line" })).toBeVisible();
  await expect(next).toHaveCount(0);
});

test("telling the chat about an interview moves the job and puts it on the calendar, once confirmed", async ({ page }) => {
  await onboard(page);
  await open(page, "/jobs?save=1");
  const save = page.getByRole("dialog", { name: "Save a job" });
  await save.getByRole("textbox", { name: "Job title" }).fill("Frontend intern");
  await save.getByRole("textbox", { name: "Company" }).fill("Globex");
  await save.getByRole("textbox", { name: "Description" }).fill("We want React and TypeScript.");
  await save.getByRole("button", { name: "Save job" }).click();
  await expect(page.getByRole("button", { name: "Frontend intern", exact: true })).toBeVisible();
  await open(page, "/home");
  await page.getByRole("textbox").fill("globex called me for an interview");
  await page.getByRole("textbox").press("Enter");
  const step = page.getByRole("region", { name: "Globex: Interview" });
  await expect(step).toContainText("2:30");
  // both are saved, and Undo takes both back
  const event = page.waitForResponse((r) => r.request().method() === "POST" && r.url().endsWith("/calendar/events") && r.ok());
  await Promise.all([event, step.getByRole("button", { name: "Confirm" }).click()]);
  await expect(step.getByRole("status")).toContainText("Confirmed");
  const gone = page.waitForResponse((r) => r.request().method() === "DELETE" && r.ok());
  await Promise.all([gone, page.getByRole("button", { name: "Undo" }).click()]);
  await expect(step.getByRole("button", { name: "Confirm" })).toBeVisible();
});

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
  const beside = page.getByRole("complementary", { name: "Your master resume" });
  await expect(beside.locator("canvas").first()).toBeVisible();
  // a page taller than the panel scrolls inside it
  await beside.hover();
  await page.mouse.wheel(0, 200);
  await expect.poll(() => beside.getByRole("document").evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  await expect(beside.getByRole("group", { name: "Zoom" })).toBeInViewport();
  await Promise.all([typeset(false), line.getByRole("button", { name: "Undo" }).click()]);
  await expect(line.getByRole("button", { name: "Add to resume" })).toBeVisible();
});

test("a CV sent to the chat adds its entries to the resume", async ({ page }) => {
  await onboard(page);
  await open(page, "/home");
  const count = () => page.getByRole("link", { name: /^Experience/ }).first().textContent();
  const before = await count();
  await page.getByLabel("Import a CV or Lattes").setInputFiles("public/resumes/jake.pdf");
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

test("links are read while you watch, GitHub's become projects, and all of it is there after a reload", async ({ page }) => {
  await onboard(page);
  await open(page, "/home");
  const chat = page.getByRole("textbox");
  await chat.fill("my site https://ana.dev/slow, my work github.com/ana and linkedin.com/in/ana");
  await chat.press("Enter");
  const said = page.getByRole("link", { name: "https://ana.dev/slow" }).first();
  await expect(said).toHaveAttribute("href", "https://ana.dev/slow");
  await expect(said).toHaveAttribute("target", "_blank");
  await expect(page.getByRole("button", { name: "Reading 3 things you sent" })).toBeVisible();
  const steps = page.getByRole("button", { name: "Read 2 of the 3 things you sent" });
  await expect(steps).toBeVisible();
  await expect(page.getByText("Thinking", { exact: true })).toBeVisible();
  await expect(page.getByText(/your queue app stands out/)).toBeVisible();
  await expect(steps).toHaveAttribute("aria-expanded", "false");
  await steps.click();
  await expect(page.getByText("Couldn't open it")).toBeVisible();

  const projects = page.getByRole("region", { name: "Projects from your GitHub" });
  await expect(projects).toContainText("Built a web app that shows the cafeteria queue, used by 600 students");
  await projects.getByRole("checkbox").uncheck();
  await expect(projects.getByRole("button", { name: "Add 0 projects" })).toBeDisabled();
  await projects.getByRole("checkbox").check();
  await Promise.all([
    page.waitForResponse((r) => r.request().method() === "PUT" && r.url().includes("/chats/") && r.ok() && !!r.request().postData()?.includes('"done":1')),
    projects.getByRole("button", { name: "Add 1 project" }).click(),
  ]);
  await expect(page.getByText("1 project added to your resume")).toBeVisible();

  await page.evaluate(() => sessionStorage.clear());
  await open(page, "/home");
  await page.getByRole("button", { name: "Chats", exact: true }).click();
  await page.getByRole("button", { name: /^What Ana sent/ }).click();
  await expect(page.getByText("1 project added to your resume")).toBeVisible();
  await expect(page.getByRole("button", { name: "Read 2 of the 3 things you sent" })).toBeVisible();
});

test("images and PDFs go with a message, and other files are refused", async ({ page }) => {
  await onboard(page);
  await open(page, "/home");
  const attach = page.getByLabel("Attach images or PDFs");
  await attach.setInputFiles({ name: "notes.zip", mimeType: "application/zip", buffer: Buffer.from("x") });
  await expect(page.getByText("Only images and PDFs can be attached.")).toBeVisible();
  await attach.setInputFiles(["public/companies/puctech.jpg", "public/resumes/jake.pdf"]);
  await expect(page.getByRole("button", { name: "Open puctech.jpg" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Remove jake.pdf" })).toBeVisible();
  const asked = page.waitForRequest((r) => r.method() === "POST" && r.url().endsWith("/chat"));
  await page.getByRole("button", { name: "Send", exact: true }).click();
  const body = (await asked).postDataJSON();
  expect(body.images).toHaveLength(1);
  expect(body.images[0]).toMatch(/^data:image\/jpeg;base64,/);
  expect(body.sources).toEqual([
    { kind: "image", name: "puctech.jpg" },
    { kind: "pdf", name: "jake.pdf", text: expect.stringContaining("Bandejão PUC") },
  ]);
  await expect(page.getByText("I read it. What did you do there?")).toBeVisible();
  await expect(page.getByRole("button", { name: "Read the 2 things you sent" })).toBeVisible();
  await page.getByRole("button", { name: "Open puctech.jpg" }).click();
  await expect(page.getByRole("dialog", { name: "puctech.jpg" })).toBeVisible();
  await page.keyboard.press("Escape");

  const next = page.waitForRequest((r) => r.method() === "POST" && r.url().endsWith("/chat"));
  await page.getByRole("textbox").fill("it was a course");
  await page.getByRole("textbox").press("Enter");
  expect((await next).postDataJSON().history[0].sources[0].text).toBe("A certificate: Docker course, 40 hours");
});

test("a reload while a link is being read leaves a chat that still answers", async ({ page }) => {
  await onboard(page);
  await open(page, "/home");
  const chat = page.getByRole("textbox");
  await chat.fill("ana.dev/slow");
  await chat.press("Enter");
  await expect(page.getByRole("button", { name: "Reading ana.dev/slow" })).toBeVisible();
  await page.reload({ waitUntil: "networkidle" });
  await chat.fill("github.com/ana");
  await chat.press("Enter");
  const added: string[] = [];
  page.on("request", (r) => r.method() === "POST" && r.url().endsWith("/experiences") && added.push(r.url()));
  await page.getByRole("button", { name: "Add 1 project" }).dblclick();
  await expect(page.getByText("1 project added to your resume")).toBeVisible();
  expect(added).toHaveLength(1);
});

test("the chat searches the web by itself, shows what it looked for and where it read it", async ({ page }) => {
  await onboard(page);
  await open(page, "/home");
  const chat = page.getByRole("textbox");
  await chat.fill("how does nubank hire juniors?");
  const searched = page.waitForRequest((r) => r.method() === "POST" && r.url().endsWith("/chat/search"));
  await chat.press("Enter");
  expect((await searched).postDataJSON()).toEqual({ query: "Nubank junior engineer hiring steps" });
  await expect(page.getByRole("button", { name: "Searching the web for “Nubank junior engineer hiring steps”" })).toBeVisible();
  await expect(page.getByText(/three steps: a take-home exercise/)).toBeVisible();
  await expect(page.getByText("Let me look.")).toHaveCount(0);
  const sources = page.getByRole("list", { name: "Sources" });
  await expect(sources.getByRole("link")).toHaveText(["building.nubank.com", "entrevia.app", "glassdoor.com"]);
  await expect(sources.getByRole("link").first()).toHaveAttribute("href", "https://building.nubank.com/hiring");
  const step = page.getByRole("button", { name: "Searched the web for “Nubank junior engineer hiring steps”" });
  await step.click();
  await expect(page.getByRole("link", { name: "How Nubank hires engineers" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Open Nubank/ })).toHaveCount(0);

  await page.getByRole("button", { name: "Try again" }).click();
  await expect(step).toHaveCount(0);
  await expect(page.getByText(/three steps: a take-home exercise/)).toBeVisible();
  await expect(step).toHaveCount(1);

  await chat.fill("and the nubank salary? here is my site https://ana.dev");
  await chat.press("Enter");
  await expect(page.getByRole("button", { name: "Checked 3 sources" })).toBeVisible();
  await expect(page.getByText(/three steps: a take-home exercise/)).toHaveCount(2);

  await chat.fill("nubank empty");
  await chat.press("Enter");
  await expect(page.getByRole("button", { name: "Found nothing for “empty”" })).toBeVisible();
  await expect(page.getByText(/From memory/)).toBeVisible();

  await page.evaluate(() => sessionStorage.clear());
  await open(page, "/home");
  await page.getByRole("button", { name: "Chats", exact: true }).click();
  await page.getByRole("button", { name: /^Interview at Nubank/ }).click();
  await expect(step).toBeVisible();
  await expect(sources.first()).toBeVisible();
});

test("stopping during a search asks for nothing more", async ({ page }) => {
  await onboard(page);
  await open(page, "/home");
  const asked: string[] = [];
  page.on("request", (r) => r.method() === "POST" && /\/chat(\/search)?$/.test(r.url()) && asked.push(new URL(r.url()).pathname));
  await page.getByRole("textbox").fill("how does nubank hire juniors?");
  await page.getByRole("textbox").press("Enter");
  await expect(page.getByRole("button", { name: /^Searching the web/ })).toBeVisible();
  const done = page.waitForResponse((r) => r.url().endsWith("/chat/search"));
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(page.getByRole("textbox")).toHaveValue("how does nubank hire juniors?");
  await done;
  await page.waitForTimeout(300);
  expect(asked).toEqual(["/chat", "/chat/search"]);
});

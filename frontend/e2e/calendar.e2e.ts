import { expect, test, type Page } from "@playwright/test";
import { onboard, open } from "./helpers";

const inDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString("en-CA");
};

// a job with the resume that was tailored to it and sent
async function apply(page: Page) {
  await onboard(page);
  await open(page, "/jobs?save=1");
  const save = page.getByRole("dialog", { name: "Save a job" });
  await save.getByRole("textbox", { name: "Job title" }).fill("Frontend intern");
  await save.getByRole("textbox", { name: "Company" }).fill("Globex");
  await save.getByRole("textbox", { name: "Description" }).fill("We want React and TypeScript.");
  await save.getByRole("button", { name: "Save job" }).click();
  await page.getByRole("region", { name: "To tailor" }).getByRole("button", { name: "Tailor a resume" }).click();
  await expect(page).toHaveURL(/\/resumes\/[\w-]{12}$/, { timeout: 30_000 });
  await open(page, "/jobs");
  await page.getByRole("region", { name: "Ready to send" }).getByRole("button", { name: "Mark as applied" }).click();
  await expect(page.getByRole("region", { name: "Applied" }).getByRole("button", { name: "Frontend intern", exact: true })).toBeVisible();
}

test("an interview opens the resume that was sent, and the calendar can be subscribed to", async ({ page, request }) => {
  await apply(page);
  await open(page, "/calendar");
  await expect(page.getByRole("heading", { name: "Walk into every interview prepared" })).toBeVisible();

  await page.getByRole("button", { name: "Add event", exact: true }).click();
  const form = page.getByRole("dialog", { name: "Add to your calendar" });
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form.getByText("Pick the job it's for.")).toBeVisible();
  await form.getByRole("combobox", { name: "Job" }).selectOption({ label: "Globex, Frontend intern" });
  await form.getByLabel("Day").fill(inDays(1));
  await form.getByLabel(/^Time/).fill("14:00");
  await form.getByRole("combobox", { name: "Length" }).selectOption("45");
  await form.getByRole("textbox", { name: /^Place or link/ }).fill("https://meet.example.com/abc");
  await form.getByRole("textbox", { name: /^Note/ }).fill("With the tech lead");
  await form.getByRole("button", { name: "Save" }).click();

  // it opens, with the move to Interviewing offered and not done
  const event = page.getByRole("dialog", { name: "Interview: Globex" });
  await expect(event.getByText("This job is still in Applied.")).toBeVisible();
  await event.getByRole("button", { name: "Close" }).first().click();
  await expect(event).toBeHidden();
  await expect(page).toHaveURL(/\/calendar$/);

  // again, from the month
  await page.getByRole("table").getByRole("button", { name: /Globex/ }).filter({ hasText: "Interview" }).click();
  await expect(event.getByText("With the tech lead")).toBeVisible();
  await expect(event.getByText(/Version 1$/)).toBeVisible();
  const pdf = page.waitForEvent("download");
  await event.getByRole("button", { name: "Download PDF" }).click();
  expect((await pdf).suggestedFilename()).toMatch(/\.pdf$/);
  const ics = page.waitForEvent("download");
  await event.getByRole("button", { name: "Add to calendar" }).click();
  expect((await ics).suggestedFilename()).toBe("rayume.ics");
  await event.getByRole("button", { name: "Move to Interviewing" }).click();
  await expect(event.getByText("This job is still in Applied.")).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(event).toBeHidden();

  // the private address works until it's turned off
  await page.getByRole("button", { name: "Use in your calendar" }).click();
  const feed = page.getByRole("dialog", { name: "See it in your own calendar" });
  await feed.getByRole("button", { name: "Turn on" }).click();
  const url = await feed.getByRole("textbox", { name: "Your private address" }).inputValue();
  const body = await (await request.get(url)).text();
  expect(body).toContain("SUMMARY:Interview: Globex\\, Frontend intern");
  expect(body).not.toContain("tech lead");
  await feed.getByRole("button", { name: "Turn off" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Turn off" }).click();
  await expect(feed.getByRole("button", { name: "Turn on" })).toBeVisible();
  expect((await request.get(url)).status()).toBe(404);

  await open(page, "/home");
  await expect(page.getByRole("link", { name: /Interview: Globex/ })).toBeVisible();
});

test("on a phone, in Portuguese, from the job", async ({ page }) => {
  await apply(page);
  await open(page, "/settings/languages");
  await page.getByRole("link", { name: /Display language/ }).click();
  await page.getByRole("radio", { name: /Português/ }).check();
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "/jobs");
  await page.getByRole("button", { name: "Frontend intern", exact: true }).first().click();
  const job = page.getByRole("dialog", { name: "Frontend intern" });
  await job.getByRole("button", { name: "Adicionar uma entrevista ou data" }).click();
  const form = page.getByRole("dialog", { name: "Adicionar ao calendário" });
  await form.getByLabel("Dia").fill(inDays(0));
  await form.getByRole("button", { name: "Salvar" }).click();
  await job.getByRole("link", { name: /^Entrevista/ }).click();

  const event = page.getByRole("dialog", { name: "Entrevista: Globex" });
  await expect(event.getByText("Hoje")).toBeVisible();
  await expect(event.getByRole("button", { name: "Baixar PDF" })).toBeVisible();
  await event.getByRole("button", { name: "Fechar" }).last().click();
  await expect(page.getByRole("button", { name: /Entrevista: Globex/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("an interview sheet quotes your own lines and is still there after a reload", async ({ page }) => {
  await apply(page);
  await page.getByRole("button", { name: "Frontend intern", exact: true }).first().click();
  await page.getByRole("dialog", { name: "Frontend intern" }).getByRole("link", { name: "Prepare for the interview" }).click();
  await expect(page.getByRole("heading", { name: "Interview at Globex" })).toBeVisible();
  await page.getByRole("button", { name: "Prepare me" }).click();
  const asked = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "What did you build with React?" }) });
  await expect(asked.getByText(/React dashboard/)).toBeVisible();
  await expect(page.getByText(/^Nothing on your resume answers this yet/)).toBeVisible();
  await page.reload();
  await expect(asked).toBeVisible();
  await expect(page.getByRole("button", { name: "Write it again" })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

import { expect, test } from "@playwright/test";
import { onboard, open } from "./helpers";

test("GitHub projects are shown before they're added, and importing again changes nothing", async ({ page }) => {
  await onboard(page);
  await open(page, "/home");
  await page.getByRole("link", { name: "Import my GitHub projects" }).click();
  const dialog = page.getByRole("dialog", { name: "Import from GitHub" });
  const name = dialog.getByLabel("GitHub username or profile link");

  await name.fill("nobody");
  await dialog.getByRole("button", { name: "Read my repositories" }).click();
  await expect(dialog.getByRole("alert")).toHaveText("GitHub has no user with that name.");

  await name.fill("https://github.com/ana");
  await dialog.getByRole("button", { name: "Read my repositories" }).click();
  await expect(dialog).toContainText("Built a web app that shows the cafeteria queue, used by 600 students");
  await expect(dialog).toContainText("course-notes");
  // nothing is chosen, so there is nothing to add
  await dialog.getByRole("checkbox").uncheck();
  await expect(dialog.getByRole("button", { name: "Add 0 projects" })).toBeDisabled();
  await dialog.getByRole("checkbox").check();
  await dialog.getByRole("button", { name: "Add 1 project" }).click();
  await expect(dialog).toBeHidden();
  const projects = page.getByRole("region", { name: "Projects" });
  await expect(projects.getByRole("button", { name: /Cafeteria queue/ })).toHaveCount(1);

  await page.getByRole("button", { name: "Import from GitHub" }).click();
  await name.fill("ana");
  await dialog.getByRole("button", { name: "Read my repositories" }).click();
  await expect(dialog).toContainText("Already in your experience");
  await expect(dialog.getByRole("checkbox")).toHaveCount(0);
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(projects.getByRole("button", { name: /Cafeteria queue/ })).toHaveCount(1);
});

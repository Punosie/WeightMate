import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const person = async (browser, info, name) => {
  const context = await browser.newContext({ ...info.project.use, permissions: ["clipboard-read", "clipboard-write"] });
  const email = `${name.toLowerCase()}-${info.project.name}-${crypto.randomUUID().slice(0, 8)}@example.com`;
  await context.addInitScript((e) => localStorage.setItem("wm.testUser", e), email);
  return { page: await context.newPage(), email, context };
};
const setUp = async (page, name, { weight = "80", target = "72" } = {}) => {
  await page.getByLabel("Your name").fill(name);
  await page.getByRole("radio", { name: "Panda" }).check({ force: true });
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Enter your weight")).toBeVisible();
  await page.getByLabel("Weight today").fill(weight);
  await page.getByLabel("Height").fill("170");
  await page.getByLabel("Year you were born").fill("1990");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Target weight").fill("45");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Start tracking" }).click();
  await expect(page.getByText(/the lowest target is 53.5 kg/)).toBeVisible();
  await page.getByLabel("Target weight").fill(target);
  await page.getByRole("button", { name: "Start tracking" }).click();
};

test("two people register, share a group and leave", async ({ browser }, info) => {
  const meera = await person(browser, info, "Meera");
  await meera.page.goto("/app");
  await meera.page.getByRole("button", { name: "Continue with Google" }).click();
  await setUp(meera.page, "Meera");
  await expect(meera.page.getByRole("heading", { name: /, Meera$/ })).toBeVisible();
  await expect(meera.page.getByText("Checked in today", { exact: true })).toBeVisible();

  // A group, with a goal and an invite link
  await meera.page.goto("/app/groups");
  await meera.page.getByRole("button", { name: "Start a group" }).click();
  await meera.page.getByLabel("Group name").fill("The Raos");
  await meera.page.getByRole("button", { name: "Create group" }).click();
  await meera.page.getByRole("button", { name: "Create an invite link" }).click();
  const link = await meera.page.getByRole("textbox", { name: "Invite link" }).inputValue();
  await meera.page.getByRole("button", { name: "Close" }).click();
  await meera.page.getByRole("button", { name: "Set a shared goal" }).click();
  await meera.page.getByLabel("Check-ins together").fill("10");
  await meera.page.getByRole("button", { name: "Set goal" }).click();
  await expect(meera.page.getByText("of 10 check-ins")).toBeVisible();

  // The second person follows the link, registers and shares only check-ins
  const arjun = await person(browser, info, "Arjun");
  await arjun.page.goto(link);
  await expect(arjun.page.getByRole("heading", { name: "Meera saved you a spot" })).toBeVisible();
  await arjun.page.getByRole("button", { name: "Continue with Google" }).click();
  await setUp(arjun.page, "Arjun", { weight: "91.4", target: "85" });
  await arjun.page.getByRole("radio", { name: /Check-ins only/ }).check();
  await arjun.page.getByRole("button", { name: "Join group" }).click();
  await expect(arjun.page.getByRole("heading", { name: "The Raos", exact: true })).toBeVisible();
  await expect(arjun.page.getByRole("button", { name: "Invite people" })).toHaveCount(0);

  await meera.page.reload();
  const people = meera.page.getByRole("region", { name: "People" });
  await expect(people.getByText("Arjun")).toBeVisible();
  await expect(people.getByRole("meter")).toHaveCount(1);
  await expect(meera.page.locator("body")).not.toContainText("91.4");
  await expect(meera.page.locator("main header")).toContainText("2 of 10 check-ins");
  await meera.page.getByRole("button", { name: "Well done" }).first().click();
  await expect(meera.page.getByRole("button", { name: "Well done, 1" })).toBeVisible();
  const { violations } = await new AxeBuilder({ page: meera.page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);

  // Arjun deletes the account and disappears from the group
  await arjun.page.goto("/app/you");
  await arjun.page.getByRole("button", { name: "Delete" }).click();
  await arjun.page.getByLabel("Type delete to confirm").fill("delete");
  await arjun.page.getByRole("button", { name: "Delete my account" }).click();
  await expect(arjun.page).toHaveURL("/");
  await meera.page.reload();
  await expect(people.getByText("Meera")).toBeVisible();
  await expect(people.getByText("Arjun")).toHaveCount(0);
  expect(await arjun.page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("wm.cache")))).toEqual([]);
  await Promise.all([meera.context.close(), arjun.context.close()]);
});

test("history, import, export, units and an email invite", async ({ browser }, info) => {
  const asha = await person(browser, info, "Asha");
  const { page } = asha;
  await page.goto("/app");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await setUp(page, "Asha");
  await expect(page.getByText("Checked in today", { exact: true })).toBeVisible();

  await page.goto("/app/you");
  await page.getByRole("button", { name: "Import" }).click();
  await page.getByLabel("CSV file").setInputFiles({ name: "old.csv", mimeType: "text/csv", buffer: Buffer.from("Date,Weight (kg)\n2026-03-01,84\n2026-03-04,83.5\n2026-03-09,83.1\nbad,1") });
  await expect(page.getByText("3 days found, 1 rows could not be read")).toBeVisible();
  await page.getByRole("button", { name: "Import 3 days" }).click();
  await expect(page.getByText("3 added")).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export CSV" }).click()]);
  expect(file.suggestedFilename()).toBe("weightmate-weights.csv");
  await page.getByRole("radio", { name: "lb" }).click({ force: true });
  await expect(page.getByText("Lose, down to 158.7 lb")).toBeVisible();

  await page.goto("/app/progress");
  await page.getByText("All", { exact: true }).click();
  await expect(page.getByRole("group", { name: /4 check-ins from/ })).toBeVisible();
  await page.getByRole("button", { name: "Edit 9 Mar 2026" }).click();
  await page.getByLabel("Weight", { exact: true }).fill("180");
  await page.getByRole("button", { name: "Save check-in" }).click();
  await expect(page.getByRole("cell", { name: "180.0 lb" }).first()).toBeVisible();

  // An invite to a Google address shows up once that person signs in
  const kabir = await person(browser, info, "Kabir");
  await page.goto("/app/groups");
  await page.getByRole("button", { name: "Start a group" }).click();
  await page.getByLabel("Group name").fill("Runners");
  await page.getByRole("button", { name: "Create group" }).click();
  await page.getByLabel("Or invite one Google account").fill(kabir.email);
  await page.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(page.getByText(/will see the invite/)).toBeVisible();
  await kabir.page.goto("/app");
  await kabir.page.getByRole("button", { name: "Continue with Google" }).click();
  await setUp(kabir.page, "Kabir");
  await kabir.page.getByRole("button", { name: "Join group" }).click();
  await kabir.page.getByRole("dialog").getByRole("button", { name: "Join group" }).click();
  await expect(kabir.page.getByRole("heading", { name: "Runners", exact: true })).toBeVisible();
  await Promise.all([asha.context.close(), kabir.context.close()]);
});

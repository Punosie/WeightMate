import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const audit = async (page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => `${n.target} ${n.any[0]?.message ?? ""}`).slice(0, 4).join(" | ")}`)).toEqual([]);
};

for (const colorScheme of ["light", "dark"]) {
  test.describe(colorScheme, () => {
    test.use({ colorScheme, reducedMotion: "reduce" });
    for (const path of ["/", "/privacy", "/nothing-here", "/app", "/demo", "/demo/progress", "/demo/groups", "/demo/groups/demo-family", "/demo/recap", "/demo/you"]) {
      test(`${path} is accessible, fits and has no errors`, async ({ page }) => {
        const errors = [];
        page.on("pageerror", (e) => errors.push(e.message));
        page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
        await page.goto(path);
        await expect(page.locator("h1")).toBeVisible();
        await audit(page);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
        expect(errors).toEqual([]);
      });
    }
  });
}

test("the built page has its metadata and content without scripts", async ({ request }) => {
  const html = await (await request.get("/")).text();
  for (const part of ['rel="canonical" href="https://weightmate.vercel.app/"', "og:image", "application/ld+json", 'name="description"', "Mates don&#x27;t", "Can my family see my weight?"]) expect(html).toContain(part);
  expect(await (await request.get("/robots.txt")).text()).toContain("Sitemap:");
  expect(await (await request.get("/sitemap.xml")).text()).not.toContain("/app");
  expect(await (await request.get("/llms.txt")).text()).toContain("# WeightMate");
});

test("the demo works without an account", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Try the demo" }).click();
  await page.getByRole("textbox", { name: "Weight in kg" }).fill("71.9");
  await page.getByRole("button", { name: "Save check-in" }).click();
  await expect(page.getByText("Checked in today", { exact: true })).toBeVisible();
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Progress" }).click();
  await page.getByRole("button", { name: /^Delete/ }).first().click();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("Check-in saved")).toHaveCount(0);
  await expect(page.getByRole("cell", { name: "71.9 kg" })).toBeVisible();
  await page.goto("/demo/groups/demo-family");
  await page.getByRole("button", { name: "Invite people" }).click();
  await page.getByRole("button", { name: "Create an invite link" }).click();
  await expect(page.getByRole("textbox", { name: "Invite link" })).toHaveValue(/\/join\//);
});

test("the slider moves the trend only a little", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("slider").fill("3");
  await expect(page.getByText("Your trend moves by +0.2 kg.")).toBeVisible();
});

test("the sign-in page says what WeightMate is", async ({ page }) => {
  await page.goto("/app");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/weight tracker/);
  await expect(page.getByText("Choose what they see")).toBeVisible();
  await page.getByRole("link", { name: "About WeightMate" }).click();
  await expect(page.getByRole("heading", { name: "Weight wobbles. Mates don't." })).toBeVisible();
});

test("Sign in on the home page goes straight to Google, then into the app", async ({ page }) => {
  await page.addInitScript((email) => localStorage.setItem("wm.testUser", email), `header-${crypto.randomUUID()}@example.com`);
  await page.goto("/");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Who's checking in?" })).toBeVisible();
});

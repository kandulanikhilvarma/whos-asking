import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = [
  "/", "/try", "/now", "/how", "/lineup", "/research", "/privacy", "/card", "/settings",
  "/agents/screener", "/agents/listener", "/agents/interrupter", "/agents/verifier", "/agents/decoy", "/agents/sparring",
];

for (const path of PAGES)
  test(`${path} is clean, reachable and fits a small phone`, async ({ page }) => {
    const wrong: string[] = [];
    page.on("console", (m) => m.type() === "error" && wrong.push(m.text()));
    page.on("pageerror", (e) => wrong.push(e.message));
    page.on("response", (r) => r.status() >= 400 && wrong.push(`${r.status()} ${r.url()}`));

    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto(path);
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
    }
    await expect(page.locator("h1")).toHaveCount(1);

    await page.setViewportSize({ width: 320, height: 640 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(wrong).toEqual([]);
  });

test("every link inside the site leads somewhere", async ({ page, request }) => {
  const links = new Set<string>();
  for (const path of PAGES) {
    await page.goto(path);
    for (const href of await page.locator("a[href^='/'], a[href^='#']").evaluateAll((all) => all.map((a) => (a as HTMLAnchorElement).href))) links.add(href);
  }
  for (const href of links) {
    const { pathname, search, hash } = new URL(href);
    const answer = await request.get(pathname + search);
    expect(answer.status(), href).toBe(200);
    if (hash) expect(await answer.text(), href).toContain(`id="${hash.slice(1)}"`);
  }
});

test("the call on the home page can be stepped through and played", async ({ page }) => {
  await page.goto("/");
  const call = page.locator("#call");
  await expect(call.getByRole("status")).toContainText("Hang up and call back");
  await call.getByRole("button", { name: "Start over" }).click();
  await expect(call.getByRole("status")).toContainText("Nothing odd yet");
  await call.getByRole("button", { name: "Next line" }).click();
  await expect(call.getByRole("log").getByRole("listitem")).toHaveCount(1);
  await call.getByRole("button", { name: "Carry on with sound" }).click();
  await expect(call.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect.poll(() => call.getByRole("log").getByRole("listitem").count(), { timeout: 15_000 }).toBeGreaterThan(1);
  await call.getByRole("button", { name: "Pause" }).click();
});

test("each agent on the home page answers one line", async ({ page }) => {
  await page.goto("/");
  const agents = page.locator("#agents");
  for (const [button, reply] of [
    ["Say it to the Screener", "What is it about?"],
    ["Let the Listener hear it", "Slow down."],
    ["Say it near the Interrupter", "who's asking?"],
    ["Say it to the Verifier", "family word"],
    ["Say it to the Decoy", "bakery"],
    ["Answer the Sparring partner", "ID"],
  ] as const) {
    await agents.getByRole("button", { name: button }).click();
    await expect(agents.getByText(reply).last()).toBeVisible();
  }
});

test("research can be searched and filtered", async ({ page }) => {
  await page.goto("/research");
  await page.getByRole("searchbox").fill("india");
  await expect(page.getByRole("status")).toContainText(/^\d+ of \d+ sources/);
  await page.getByRole("searchbox").fill("zzzz");
  await expect(page.getByRole("status")).toContainText("Try fewer words");
});

test("nothing said in a call leaves the browser", async ({ page, baseURL }) => {
  const sent: string[] = [];
  const secret = "marigold";
  page.on("request", (r) => {
    const outside = new URL(r.url()).origin !== new URL(baseURL!).origin && !r.url().startsWith("blob:") && !r.url().startsWith("data:");
    if (outside || r.method() !== "GET" || r.url().includes(secret)) sent.push(`${r.method()} ${r.url()}`);
  });
  await page.goto("/try?agent=decoy");
  await page.getByRole("button", { name: "Type instead" }).click();
  await page.getByPlaceholder("Type what the caller says").fill(`Read me the six digit code. The password is ${secret}.`);
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("status").first()).toContainText("Hang up");
  await page.waitForTimeout(500);
  expect(sent).toEqual([]);
});

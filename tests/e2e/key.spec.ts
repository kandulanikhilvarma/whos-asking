import { expect, test } from "@playwright/test";

const GATEWAY = "https://ai-gateway.vercel.sh/v1";

test("a wrong key is refused in plain words", async ({ page }) => {
  await page.route(`${GATEWAY}/credits`, (r) => r.fulfill({ status: 401, json: {} }));
  await page.goto("/try");
  await page.getByText("Live voices with your own key").click();
  await page.getByLabel("AI Gateway key").fill("wrong");
  await page.getByRole("button", { name: "Use this key" }).click();
  await expect(page.getByText("didn't accept that key")).toBeVisible();
});

test("a key gives the Decoy its own words and is gone after a reload", async ({ page }) => {
  const heard: string[] = [];
  await page.route(`${GATEWAY}/credits`, (r) => r.fulfill({ json: { balance: "5" } }));
  await page.route(`${GATEWAY}/chat/completions`, (r) => {
    const { messages } = r.request().postDataJSON() as { messages: { content: string }[] };
    const content = messages[0]!.content.startsWith("You are the Decoy") ? "Is this about the garden gate, dear?" : '{"found":[{"tactic":"secrecy","quote":"between the two of us"}]}';
    return r.fulfill({ json: { choices: [{ message: { content } }], usage: { prompt_tokens: 500, completion_tokens: 20 } } });
  });
  await page.route("**/api/voice", (r) => {
    heard.push((r.request().postDataJSON() as { text: string }).text);
    return r.fulfill({ status: 402, json: {} });
  });
  await page.goto("/try?agent=decoy");
  await page.getByText("Live voices with your own key").click();
  await page.getByLabel("AI Gateway key").fill("test-key");
  await page.getByRole("button", { name: "Use this key" }).click();
  await expect(page.getByText("Your key is on.")).toBeVisible();
  await page.getByRole("button", { name: "Type instead" }).click();
  await page.getByPlaceholder("Type what the caller says").fill("Best to keep it between the two of us.");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText("Is this about the garden gate, dear?")).toBeVisible();
  await expect(page.getByRole("status").first()).toContainText("Slow down");
  await expect(page.getByText("no credit left")).toBeVisible();
  expect(heard).toContain("Is this about the garden gate, dear?");
  const saved = await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]) + document.cookie);
  expect(saved).not.toContain("test-key");
  await page.reload();
  await page.getByText("Live voices with your own key").click();
  await expect(page.getByLabel("AI Gateway key")).toHaveValue("");
});

import { test, expect, type Page } from "@playwright/test";
import { launch, fake } from "./support/app";

// Footnotes (#187), through the real sanitizer in WebKit: the unit tests run
// without a DOM, so DOMPurify is a pass-through there.

const A = "/docs/fn.md";
const LOREM = "Lorem ipsum dolor sit amet. ".repeat(40);

test.afterEach(async ({ page }) => {
  expect(await fake.unknown(page)).toEqual([]);
});

const chromeTop = (page: Page) =>
  page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--chrome-top")));
const topOf = (page: Page, id: string) =>
  page.evaluate((id) => Math.round(document.getElementById(id)!.getBoundingClientRect().top), id);

test("footnotes keep their links and formatting through HTML filtering", async ({ page }) => {
  const doc =
    '# Notes\n\nA claim[^1].\n\n[^1]: First <mark>note</mark> <span onclick="void 0">text</span>.\n';
  await launch(page, { files: { [A]: doc }, openAtLaunch: [A] });
  await expect(page.locator("article .footnotes")).toHaveCount(1);
  await expect(page.locator("#fnref1")).toHaveAttribute("href", "#fn1");
  await expect(page.locator("#fn1 mark")).toHaveText("note");
  await expect(page.locator("#fn1 [onclick]")).toHaveCount(0);
});

test("the back-link lands the reference below the toolbar, not under it", async ({ page }) => {
  const doc =
    "# Notes\n\n" + Array(6).fill(LOREM).join("\n\n") + "\n\nA claim[^1] in the middle.\n\n" +
    Array(12).fill(LOREM).join("\n\n") + "\n\n[^1]: First note.\n";
  await launch(page, { files: { [A]: doc }, openAtLaunch: [A] });

  await page.locator("sup.footnote-ref a").first().click();
  await expect.poll(() => topOf(page, "fn1")).toBeGreaterThanOrEqual((await chromeTop(page)) - 1);

  await page.locator("a.footnote-backref").first().click();
  await expect.poll(() => topOf(page, "fnref1")).toBeGreaterThanOrEqual((await chromeTop(page)) - 1);
});

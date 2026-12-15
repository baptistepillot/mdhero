import { test, expect } from "@playwright/test";
import { launch } from "./support/app";

const path = "/docs/html.md";
const markdown = [
  "# HTML formatting",
  "",
  "| Lines | Lists | Other |",
  "| --- | :--- | --- |",
  "| Morning<br>Afternoon<br />Evening | <ul><li>First **item**</li><li>Next<ol start=3><li>Nested item</li></ol></li></ul> | H<sub>2</sub>O and x<sup>2</sup> |",
  "",
  "<dl><dt>Term</dt><dd>A definition with <mark>highlighting</mark></dd></dl>",
  "",
  "<table>",
  '<tr><td colspan="2">Merged cells</td></tr>',
  "<tr><td>A</td><td>B</td></tr>",
  "</table>",
  "",
  "<details><summary>More formatting</summary><p>Included in print.</p></details>",
  "",
  "Literal: `<br>` and \\<br>.",
  "",
  "```html",
  "<ul><li>Code sample</li></ul>",
  "```",
].join("\n");

test("formats HTML inside Markdown tables in the reader and in print", async ({ page }) => {
  await launch(page, { files: { [path]: markdown }, openAtLaunch: [path] });
  const article = page.locator("article.md-content");
  const cells = article.locator("table").first().locator("tbody > tr > td");
  const list = cells.nth(1).locator("ul");

  for (const media of ["screen", "print"] as const) {
    await page.emulateMedia({ media });
    await expect(cells.first()).toHaveJSProperty("innerText", "Morning\nAfternoon\nEvening");
    await expect(list.locator(":scope > li")).toHaveCount(2);
    await expect(list.locator("li").first()).toHaveCSS("list-style-type", "disc");
    await expect(list.locator("li strong")).toHaveText("item");
    await expect(list.locator("ol")).toHaveAttribute("start", "3");
    await expect(cells.nth(2).locator("sub")).toHaveText("2");
    await expect(cells.nth(2).locator("sup")).toHaveText("2");
    await expect(article.locator("dl dd mark")).toHaveText("highlighting");
    await expect(article.locator("td[colspan='2']")).toHaveText("Merged cells");
    await expect(article.locator("pre code")).toHaveText("<ul><li>Code sample</li></ul>");
    await expect(article.locator("p").filter({ hasText: "Literal:" })).toHaveText("Literal: <br> and <br>.");
  }
  await expect(page.locator(".page-root")).toHaveCSS("min-height", "0px");
  await expect(article.locator("details > p")).toBeVisible();
});

test("filters author-supplied scripts, embedded content and app attributes", async ({ page }) => {
  const input = [
    "# Filtered HTML",
    "",
    '<script type="text/plain">script content</script>',
    '<iframe title="Embedded page"></iframe>',
    '<style>p { color: red }</style>',
    "",
    '<p class="code-copy-btn" style="color:red" data-source-line="99" onclick="void 0">Visible <b>text</b></p>',
    "",
    "<details open><summary>More</summary><p>Details remain visible.</p></details>",
  ].join("\n");
  await launch(page, { files: { [path]: input }, openAtLaunch: [path] });
  const article = page.locator("article.md-content");
  await expect(article.locator("b")).toHaveText("text");
  await expect(article.locator("details > p")).toBeVisible();
  await expect(article.locator("script, iframe, style, [onclick], [style], .code-copy-btn, [data-source-line='99']")).toHaveCount(0);
  await expect(article).not.toContainText("script content");
});

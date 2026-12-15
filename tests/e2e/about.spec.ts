import { expect, test } from "@playwright/test";
import { fake, launch } from "./support/app";

test("About credits the HTML support and opens the fork in the system browser", async ({ page }) => {
  await launch(page);
  await expect(page.getByRole("heading", { name: "MDHero", exact: true })).toBeVisible();
  await page.evaluate(() => {
    const app = window as unknown as { isTauri: boolean; __mdhero_about(): void };
    app.isTauri = true;
    app.__mdhero_about();
  });

  await expect(page.getByRole("heading", { name: "About MDHero" })).toBeVisible();
  await expect(page.getByText("Version 0.0.0-e2e-bp")).toBeVisible();
  await expect(page.getByText("Enhanced version by bp:")).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "HTML support in Markdown" })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "an even more Zen mode" })).toBeVisible();
  await expect(page.getByRole("link", { name: "github.com/vaibhav-kakde-in/mdhero" })).toBeVisible();

  const fork = page.getByRole("link", { name: "github.com/baptistepillot/mdhero" });
  const url = "https://github.com/baptistepillot/mdhero";
  await expect(fork).toHaveAttribute("href", url);
  await fork.click();
  await expect.poll(() => fake.callsTo(page, "plugin:opener|open_url")).toEqual([
    expect.objectContaining({ url }),
  ]);
});

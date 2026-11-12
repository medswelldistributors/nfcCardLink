// S6 — scroll to 72 cards, open a product, go Back: at least 72 cards, and the scroll position within 200 px.
import { expect, test } from "@playwright/test";
import { cards } from "./helpers";

test("S6 Back from a product restores the list and the scroll position", async ({ page }) => {
  await page.goto("/catlogue");
  while ((await cards(page).count()) < 72) {
    const n = await cards(page).count();
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(() => cards(page).count()).toBeGreaterThan(n);
  }

  const target = cards(page).nth(69);
  await target.scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => window.scrollY);
  await target.locator(".card-title a").click();
  await expect(page).toHaveURL(/\/products\//);
  await expect(page.locator("h1")).toHaveCount(1);

  await page.goBack();
  await expect(page).toHaveURL(/\/catlogue$/);
  await expect.poll(() => cards(page).count()).toBeGreaterThanOrEqual(72);
  await expect.poll(async () => Math.abs((await page.evaluate(() => window.scrollY)) - y), `scrollY was ${y}`).toBeLessThanOrEqual(200);
});

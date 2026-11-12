// S9 — an unknown product URL: 404, "Product not found", and a search link that works.
import { expect, test } from "@playwright/test";

test("S9 unknown product → Product not found + working search link", async ({ page }) => {
  const res = await page.goto("/products/zz-not-built-yet");
  expect(res?.status()).toBe(404);
  await expect(page.locator("h1")).toHaveText("Product not found");

  await page.click("#fallback-search-link");
  await expect(page).toHaveURL(/\/catlogue\?q=zz(%20|\+)not(%20|\+)built(%20|\+)yet$/);
  await expect(page.locator("#search-input")).toHaveValue("zz not built yet");
  await expect(page.locator("#empty-state")).toContainText("No products found");
});

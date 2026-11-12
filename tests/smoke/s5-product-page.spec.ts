// S5 — a card title opens /products/<slug>: one h1, JSON-LD parses, "Add to order" raises the badge by 1.
import { expect, test } from "@playwright/test";
import { cards } from "./helpers";

test("S5 product page from a card title", async ({ page, request }) => {
  await page.goto("/catlogue");
  const link = cards(page).first().locator(".card-title a");
  const href = (await link.getAttribute("href"))!;
  expect(href).toMatch(/^\/products\/[a-z0-9-]+$/);

  await link.click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  await expect(page.locator("h1")).toHaveCount(1);

  // JSON-LD as search engines get it: in the static HTML.
  const html = await (await request.get(href)).text();
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].map((m) => JSON.parse(m[1]));
  expect(blocks.map((b) => b["@type"])).toEqual(expect.arrayContaining(["Product", "BreadcrumbList"]));

  const badge = page.locator(".floating-order-btn .item-count-badge");
  const before = Number(await badge.textContent());
  await page.check("#add-to-order");
  await expect(badge).toHaveText(String(before + 1));
});

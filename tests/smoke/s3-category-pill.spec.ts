// S3 — the Tablet pill: URL /catlogue/tablet, and every card's form maps to "tablet" (the 3.3 rule).
import { expect, test } from "@playwright/test";
import { categoryOf } from "../../lib/catalogue/categories";
import { cardIds, catalogueJson } from "./helpers";

test("S3 the Tablet pill shows only tablets", async ({ page, request }) => {
  const byId = new Map((await catalogueJson(request)).products.map((p) => [p.id, p]));

  await page.goto("/catlogue");
  await page.locator("#filter-bar").getByRole("link", { name: "Tablet", exact: true }).click();
  await expect(page).toHaveURL(/\/catlogue\/tablet$/);
  await expect(page.locator('#filter-bar [aria-current="page"]')).toHaveText("Tablet");

  await expect.poll(async () => (await cardIds(page)).map((id) => categoryOf(byId.get(id)?.form))).toEqual(Array(24).fill("tablet"));
});

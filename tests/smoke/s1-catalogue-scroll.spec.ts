// S1 — /catlogue: 24 cards before scrolling; scrolling to the end shows every product in the data file.
import { expect, test } from "@playwright/test";
import { cards, catalogueJson, settle } from "./helpers";

test("S1 24 cards before scrolling, every product after scrolling to the end", async ({ page, request }) => {
  const { products } = await catalogueJson(request);

  const html = await (await request.get("/catlogue")).text();
  expect(html.match(/data-product-id="/g) ?? []).toHaveLength(24); // in the static HTML, for search engines

  await page.goto("/catlogue");
  await settle(page); // the data file loads when the browser is idle; that alone adds no cards
  await expect(cards(page)).toHaveCount(24);

  let shown = 24;
  while (shown < products.length) {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(() => cards(page).count(), `stuck at ${shown} of ${products.length}`).toBeGreaterThan(shown);
    shown = await cards(page).count();
  }
  expect(shown).toBe(products.length);
  await expect(page.getByRole("button", { name: "Load more" })).toHaveCount(0);
});

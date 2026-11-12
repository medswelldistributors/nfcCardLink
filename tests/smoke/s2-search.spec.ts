// S2 — search "para": every card matches by name, content or company; clearing restores; ?q= survives a reload.
import { expect, test } from "@playwright/test";
import { cardIds, catalogueJson } from "./helpers";

test("S2 search matches name, content or company, clears, and survives a reload", async ({ page, request }) => {
  const { products } = await catalogueJson(request);
  const byId = new Map(products.map((p) => [p.id, p]));
  const hasPara = (id: string) => {
    const p = byId.get(id)!;
    return [p.name, p.content, p.companyName].some((s) => (s ?? "").toLowerCase().includes("para"));
  };
  const expected = products.filter((p) => hasPara(p.id)).length;
  const allMatch = async () => {
    const ids = await cardIds(page);
    return ids.length > 0 && ids.every(hasPara);
  };

  await page.goto("/catlogue");
  const unfiltered = await cardIds(page);

  await page.fill("#search-input", "para");
  await expect(page).toHaveURL(/\/catlogue\?q=para$/);
  await expect.poll(allMatch).toBe(true);
  await expect(page.locator("p[aria-live]")).toContainText(`of ${expected} products`);

  await page.fill("#search-input", "");
  await expect(page).toHaveURL(/\/catlogue$/);
  await expect.poll(() => cardIds(page)).toEqual(unfiltered);

  await page.fill("#search-input", "para");
  await expect(page).toHaveURL(/\?q=para$/);
  await page.reload();
  await expect(page.locator("#search-input")).toHaveValue("para");
  await expect.poll(allMatch).toBe(true);
});

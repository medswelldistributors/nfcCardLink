// S4 — the order: tick 2, change quantity and unit, survive a reload, WhatsApp URL = the old loop's, clear.
import { expect, test } from "@playwright/test";
import { card, cardIds, catalogueJson, units } from "./helpers";

// ---- OLD (verbatim from legacy/product.js, submit-order-btn click handler; same as the golden test) ----
function oldWhatsappUrl(selectedProducts: Map<string, { quantity: number; unit: string }>) {
  let message = "Hello MedsWell! I would like to place an order for:\n\n";
  selectedProducts.forEach((details, productName) => {
    message += `- ${productName}: ${details.quantity} ${details.unit}(s)\n`;
  });
  const whatsappNumber = "919904685222";
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}
// ---- end OLD ----

test("S4 order: tick, edit, reload, submit via WhatsApp, clear", async ({ page, context, request }) => {
  const byId = new Map((await catalogueJson(request)).products.map((p) => [p.id, p]));
  // The popup must not reach WhatsApp; its URL is what we check.
  await context.route("https://wa.me/**", (route) => route.fulfill({ status: 200, contentType: "text/plain", body: "WhatsApp (stub)" }));

  await page.goto("/catlogue");
  const ids = await cardIds(page);
  const a = byId.get(ids[0])!;
  const b = ids.slice(1).map((id) => byId.get(id)!).find((p) => units(p).length > 1 && p.name !== a.name)!;
  const badge = page.locator(".floating-order-btn .item-count-badge");

  await card(page, a.id).locator(".product-checkbox").check();
  await card(page, b.id).locator(".product-checkbox").check();
  await card(page, a.id).locator(".quantity-input").fill("3");
  await card(page, b.id).locator(".quantity-unit-select").selectOption(units(b)[1]);
  await expect(badge).toHaveText("2");

  await page.reload();
  await expect(card(page, a.id).locator(".product-checkbox")).toBeChecked();
  await expect(card(page, b.id).locator(".product-checkbox")).toBeChecked();
  await expect(card(page, a.id).locator(".quantity-input")).toHaveValue("3");
  await expect(card(page, b.id).locator(".quantity-unit-select")).toHaveValue(units(b)[1]);

  await page.locator(".floating-order-btn").click();
  await expect(page.locator("#order-modal-body li")).toHaveCount(2);

  const golden = oldWhatsappUrl(
    new Map([
      [a.name, { quantity: 3, unit: units(a)[0] }],
      [b.name, { quantity: 1, unit: units(b)[1] }],
    ]),
  );
  const [popup] = await Promise.all([page.waitForEvent("popup"), page.click("#submit-order-btn")]);
  await popup.waitForLoadState();
  expect(popup.url()).toBe(golden);
  await popup.close();

  await page.click("#clear-order-btn");
  await expect(page.locator("#order-modal-body")).toContainText("No products selected.");
  await expect(badge).toHaveText("0");
  expect(await page.evaluate(() => localStorage.getItem("medswell-cart-v1"))).toBeNull();
});

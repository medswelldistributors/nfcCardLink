// S10 — emulator build on 3397: freshness between builds. Edits go to the EMULATOR only (demo-medswell).
import { expect, test } from "@playwright/test";
import { bumpMeta, catalogueJson, emuCommit, emuName, firestoreRequests, settle } from "./helpers";

test.describe.configure({ mode: "serial" });

const stamp = Date.now();
const NEW_ID = `zzSmoke${stamp}`;
const NEW_NAME = `ZZ Smoke Test ${stamp}`;
const NEW_SLUG = `zz-smoke-test-${stamp}`;

test("S10 (d) no edits since the build → exactly 1 Firestore request per page load", async ({ browser, request }) => {
  const data = await catalogueJson(request);
  const product = data.products[0];
  for (const path of ["/catlogue", `/products/${product.slug}`]) {
    const context = await browser.newContext(); // fresh sessionStorage = a real first visit
    const page = await context.newPage();
    const reqs = firestoreRequests(page);
    await page.goto(path);
    await settle(page);
    expect(reqs, `${path}: ${reqs.join(", ")}`).toHaveLength(1);
    expect(reqs[0]).toMatch(/^GET .*\/meta\/catalogue/);
    await context.close();
  }
});

test("S10 (a) a changed rate shows on the product page", async ({ browser, request }) => {
  const data = await catalogueJson(request);
  const product = data.products.find((p) => p.rate)!;
  const newRate = 4321.5;
  await emuCommit(request, [
    {
      update: { name: emuName(`catlogue/${product.id}`), fields: { rate: { doubleValue: newRate } } },
      updateMask: { fieldPaths: ["rate"] },
      updateTransforms: [{ fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }],
    },
    bumpMeta(),
  ]);
  const context = await browser.newContext();
  const page = await context.newPage();
  const reqs = firestoreRequests(page);
  await page.goto(`/products/${product.slug}`);
  await expect(page.locator(".product-prices")).toContainText(`₹ ${newRate}`);
  await settle(page);
  expect(reqs.length, reqs.join(", ")).toBe(3); // meta + createdAt query + updatedAt query
  await context.close();
});

test("S10 (b) a new product shows in search and on its fallback page", async ({ browser, request }) => {
  await emuCommit(request, [
    {
      update: {
        name: emuName(`catlogue/${NEW_ID}`),
        fields: {
          name: { stringValue: NEW_NAME },
          companyName: { stringValue: "Smoke Labs" },
          content: { stringValue: "Testium" },
          form: { stringValue: "Tablet" },
          mg: { stringValue: "5mg" },
          mrp: { integerValue: "50" },
          rate: { integerValue: "40" },
          unitOfSale: { stringValue: "PCS|BOX" },
          unitName: { stringValue: "Strip" },
          imageUrl: { nullValue: null },
          id: { stringValue: NEW_ID },
        },
      },
      updateTransforms: [{ fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" }],
    },
    bumpMeta(),
  ]);

  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("/catlogue");
  await settle(page);
  await page.fill("#search-input", "ZZ Smoke Test");
  await expect(page.locator("article", { hasText: NEW_NAME })).toHaveCount(1);

  const res = await page.goto(`/products/${NEW_SLUG}`);
  expect(res?.status()).toBe(404); // not built yet: search engines wait for the next build
  await expect(page.locator("h1")).toContainText(NEW_NAME); // …but people see the product
  await expect(page.locator(".product-prices")).toContainText("₹ 40");
  await context.close();
});

test("S10 (c) a deleted product is gone, and a built product's page shows a banner", async ({ browser, request }) => {
  const data = await catalogueJson(request);
  const built = data.products.find((p) => p.rate && p.slug !== data.products[0].slug)!;
  await emuCommit(request, [{ delete: emuName(`catlogue/${NEW_ID}`) }, bumpMeta(NEW_ID)]);
  await emuCommit(request, [{ delete: emuName(`catlogue/${built.id}`) }, bumpMeta(built.id)]);

  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("/catlogue");
  await settle(page);
  await page.fill("#search-input", "ZZ Smoke Test");
  await expect(page.locator("#empty-state")).toBeVisible();
  await page.fill("#search-input", built.name);
  await expect(page.locator("article", { has: page.locator(`a[href="/products/${built.slug}"]`) })).toHaveCount(0);

  await page.goto(`/products/${NEW_SLUG}`);
  await expect(page.locator("h1")).toHaveText("Product not found");

  await page.goto(`/products/${built.slug}`);
  await expect(page.locator("#product-deleted-banner")).toContainText("This product is no longer in the catalogue");
  await expect(page.locator("#add-to-order")).toBeDisabled();
  await context.close();
});

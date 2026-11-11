// S11 — admin flows on `npm run dev:emulator` (3301) + the emulator. Never run against live data.
import { expect, test } from "@playwright/test";
import { EMU_DOCS, emuGet } from "./helpers";

test.describe.configure({ mode: "serial" });

const ADMIN = { email: "admin@test.local", password: "test-pass-123" };
const stamp = Date.now();
const VALID = `ZZ Admin Smoke ${stamp}`;
const BAD = `ZZ Admin Bad Url ${stamp}`;
const block = (name: string, image: string) => [name, "Smoke Labs", "Testium", "Tablet", "5mg", "50", "40", "Strip", "Tablet", image].join("\n");

test.beforeAll(async ({ request }, info) => {
  const base = info.project.use.baseURL ?? "";
  if (!/localhost:3301|127\.0\.0\.1:3301/.test(base)) throw new Error(`S11 must run against dev:emulator on 3301, not ${base}`);
  const res = await request.get(`${EMU_DOCS}/meta/catalogue`);
  if (res.status() >= 500) throw new Error("Firestore emulator is not running");
});

async function findByName(request: import("@playwright/test").APIRequestContext, name: string) {
  const res = await request.post(`${EMU_DOCS}:runQuery`, {
    headers: { Authorization: "Bearer owner" },
    data: { structuredQuery: { from: [{ collectionId: "catlogue" }], where: { fieldFilter: { field: { fieldPath: "name" }, op: "EQUAL", value: { stringValue: name } } } } },
  });
  const rows = (await res.json()) as { document?: { name: string; fields: Record<string, unknown> } }[];
  return rows.flatMap((r) => (r.document ? [r.document] : []));
}

test("S11 admin: guard, login errors, add (1 ok + 1 bad URL), update, delete, logout", async ({ page, context, request }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);

  // Signed out → /login
  await page.goto("/admin/update-product");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator(".admin-navbar")).toHaveCount(0);

  // Wrong password
  await page.fill("#email", ADMIN.email);
  await page.fill("#password", "wrong-pass-999");
  await page.click("#loginBtn");
  await expect(page.locator("#alert-text")).toHaveText("Invalid email or password.");

  // Right password → Add Product
  await page.fill("#password", ADMIN.password);
  await page.click("#loginBtn");
  await expect(page).toHaveURL(/\/admin\/add-product$/);
  await expect(page.locator("#firebase-target-badge")).toHaveText("EMULATOR");

  // Paste 2 products: one valid, one with "not-a-url" as its image
  await page.evaluate((t) => navigator.clipboard.writeText(t), `${block(VALID, "https://example.com/x.png")}\n\n${block(BAD, "not-a-url")}`);
  await page.click("#pasteBtn");
  await expect(page.locator("#line-counter")).toHaveText("2 Products Found");
  await page.click("#addProductForm button[type=submit]");
  await expect(page.locator("#results-added")).toContainText("1 Added");
  await expect(page.locator("#results-failed")).toContainText("1 Failed");
  await expect(page.locator(".result-item", { hasText: BAD })).toContainText("imageUrl must be a valid URL (https://...)");
  await expect(page.locator("#results-note")).toHaveText("Saved. Visitors see it now. Google sees it after the next site build.");

  // The new document has exactly the add fields (3.4): no isPopular
  const [added] = await findByName(request, VALID);
  expect(added, "added doc").toBeTruthy();
  expect(Object.keys(added.fields).sort()).toEqual(["companyName", "content", "createdAt", "form", "id", "imageUrl", "mg", "mrp", "name", "rate", "unitName", "unitOfSale"]);
  expect((added.fields.unitOfSale as { stringValue: string }).stringValue).toBe("PCS|BOX");
  const addedId = added.name.slice(added.name.lastIndexOf("/") + 1);
  expect((added.fields.id as { stringValue: string }).stringValue).toBe(addedId);
  expect(await findByName(request, BAD)).toHaveLength(0);
  await page.keyboard.press("Escape");

  // Update: change the rate
  await page.click('a.nav-link[href="/admin/update-product"]');
  await expect(page).toHaveURL(/\/admin\/update-product$/);
  await expect(page.locator("#toast-message")).toContainText("Loaded");
  await page.fill("#search-input", VALID);
  await page.locator(".product-item", { hasText: VALID }).click();
  await page.fill("#rate", "41.5");
  await page.click("#updateProductForm button[type=submit]");
  await expect(page.locator("#toast-message")).toHaveText("Product updated successfully!");
  await expect(page.locator("#saved-hint")).toContainText("Saved. Visitors see it now.");
  const updated = await emuGet(request, `catlogue/${addedId}`);
  expect(updated.json.fields.updatedAt?.timestampValue, "updatedAt").toBeTruthy();
  expect(updated.json.fields.rate.doubleValue).toBe(41.5);

  // Delete with confirm
  page.once("dialog", (d) => d.accept());
  await page.click("#deleteBtn");
  await expect(page.locator("#toast-message")).toHaveText("Product deleted successfully!");
  expect((await emuGet(request, `catlogue/${addedId}`)).status).toBe(404);
  const meta = await emuGet(request, "meta/catalogue");
  const deletedIds = (meta.json.fields.deletedIds.arrayValue.values ?? []).map((v: { stringValue: string }) => v.stringValue);
  expect(deletedIds).toContain(addedId);

  // The rules: a write without a token is refused
  const anon = await request.patch(`${EMU_DOCS}/catlogue/anon-write-test`, { data: { fields: { name: { stringValue: "x" } } } });
  expect(anon.status()).toBe(403);
  const anonMeta = await request.patch(`${EMU_DOCS}/meta/catalogue`, { data: { fields: { version: { stringValue: "x" } } } });
  expect(anonMeta.status()).toBe(403);

  // Logout → /login
  await page.click("#logoutBtn");
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/admin/add-product");
  await expect(page).toHaveURL(/\/login$/);
});

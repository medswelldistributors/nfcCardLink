import type { APIRequestContext, BrowserContext, Page } from "@playwright/test";

// ---------- the static data file ----------
export type WireProduct = { id: string; slug: string; name: string; companyName?: string; content?: string; form?: string; rate?: number; mrp?: number; unitOfSale?: string; isPopular?: true };
export async function catalogueJson(request: APIRequestContext): Promise<{ snapshotAt: string; products: WireProduct[] }> {
  const res = await request.get("/data/catalogue.json");
  if (!res.ok()) throw new Error(`/data/catalogue.json → ${res.status()}`);
  return res.json();
}

// ---------- catalogue cards ----------
export const cards = (page: Page) => page.locator("#product-list > [data-product-id]");
export const cardIds = (page: Page) => cards(page).evaluateAll((els) => els.map((e) => e.getAttribute("data-product-id") ?? ""));
export const card = (page: Page, id: string) => page.locator(`#product-list > [data-product-id="${id}"]`);
/** "PCS|BOX" → ["PCS", "BOX"], as the card draws its unit select. */
export const units = (p: WireProduct) => (p.unitOfSale ?? "").split("|").map((s) => s.trim());

// ---------- Firestore requests made by a page ----------
export function firestoreRequests(page: Page, host: RegExp = /firestore\.googleapis\.com|127\.0\.0\.1:8085/) {
  const urls: string[] = [];
  page.on("request", (r) => {
    if (host.test(r.url())) urls.push(`${r.method()} ${r.url().replace(/key=[^&]+/, "key=…")}`);
  });
  return urls;
}

/** Waits until the catalogue data and the freshness check have settled. */
export async function settle(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(500);
}

// ---------- emulator (S10/S11 only) ----------
const EMU_PROJECT = "demo-medswell";
export const EMU_DOCS = `http://127.0.0.1:8085/v1/projects/${EMU_PROJECT}/databases/(default)/documents`;
export const emuName = (path: string) => `projects/${EMU_PROJECT}/databases/(default)/documents/${path}`;

export async function emuCommit(request: APIRequestContext, writes: unknown[]) {
  const res = await request.post(`${EMU_DOCS}:commit`, { headers: { Authorization: "Bearer owner" }, data: { writes } });
  if (!res.ok()) throw new Error(`emulator commit → ${res.status()} ${await res.text()}`);
  return res.json();
}

/** What the admin pages do after a write: version = server time (+ the deleted id). */
export function bumpMeta(deletedId?: string) {
  return {
    update: { name: emuName("meta/catalogue"), fields: {} },
    updateMask: { fieldPaths: [] },
    updateTransforms: [
      { fieldPath: "version", setToServerValue: "REQUEST_TIME" },
      ...(deletedId ? [{ fieldPath: "deletedIds", appendMissingElements: { values: [{ stringValue: deletedId }] } }] : []),
    ],
  };
}

export async function emuGet(request: APIRequestContext, path: string) {
  const res = await request.get(`${EMU_DOCS}/${path}`, { headers: { Authorization: "Bearer owner" } });
  return { status: res.status(), json: res.ok() ? await res.json() : null };
}

export async function freshPage(context: BrowserContext) {
  return context.newPage();
}

// S8 — public pages: no Firebase SDK download, no Firestore Listen channel, at most 3 Firestore requests.
import { expect, test } from "@playwright/test";
import { catalogueJson, firestoreRequests, settle } from "./helpers";

test("S8 no Firebase SDK on /catlogue and a product page", async ({ browser, request }) => {
  const { products } = await catalogueJson(request);
  for (const path of ["/catlogue", `/products/${products[0].slug}`]) {
    const context = await browser.newContext(); // a first visit: no cached freshness state
    const page = await context.newPage();
    const urls: string[] = [];
    page.on("request", (r) => urls.push(r.url()));
    const firestore = firestoreRequests(page, /firestore\.googleapis\.com/);

    await page.goto(path);
    await settle(page);

    expect(urls.filter((u) => u.includes("gstatic.com/firebasejs")), path).toEqual([]);
    expect(urls.filter((u) => u.includes("/Listen/channel")), path).toEqual([]);
    expect(firestore.length, `${path}: ${firestore.join(", ")}`).toBeLessThanOrEqual(3);
    await context.close();
  }
});

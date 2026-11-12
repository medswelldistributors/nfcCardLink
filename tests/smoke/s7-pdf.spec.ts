// S7 — the PDF: a download named MedsWell_Catalogue_<today>.pdf, over 30 KB. The live site's PDF is saved
// next to it, downloaded the same way, so page 1 of both can be compared by eye.
import fs from "node:fs";
import { expect, test } from "@playwright/test";

const LIVE = "https://medswelldistributors.in/catlogue.html";

test("S7 PDF download (new + live, for the page-1 comparison)", async ({ page, browser }, testInfo) => {
  test.setTimeout(180_000);
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  await page.goto("/catlogue");
  const [download] = await Promise.all([page.waitForEvent("download", { timeout: 60_000 }), page.click("#generate-pdf-btn")]);
  expect(download.suggestedFilename()).toBe(`MedsWell_Catalogue_${today}.pdf`);
  const newPdf = testInfo.outputPath("new.pdf");
  await download.saveAs(newPdf);
  expect(fs.statSync(newPdf).size).toBeGreaterThan(30 * 1024);

  // Live site, read-only: its PDF button reads the public catalogue.
  const context = await browser.newContext();
  const live = await context.newPage();
  await live.goto(LIVE, { waitUntil: "domcontentloaded" });
  await live.waitForFunction(() => "jspdf" in window, null, { timeout: 60_000 });
  const [liveDownload] = await Promise.all([live.waitForEvent("download", { timeout: 120_000 }), live.click("#generate-pdf-btn")]);
  const livePdf = testInfo.outputPath("live.pdf");
  await liveDownload.saveAs(livePdf);
  await context.close();

  console.log(`S7 compare page 1:\n  new:  ${newPdf} (${fs.statSync(newPdf).size} B)\n  live: ${livePdf} (${fs.statSync(livePdf).size} B)`);
});

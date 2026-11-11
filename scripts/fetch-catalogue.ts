// prebuild: read the live catalogue (public, read-only REST) and write public/data/catalogue.json.
// Usage: tsx scripts/fetch-catalogue.ts [--if-missing]
import fs from "node:fs";
import path from "node:path";
import { loadEnvLocal } from "./env";

const OUT_FILE = path.join(process.cwd(), "public", "data", "catalogue.json");

async function main() {
  if (process.argv.includes("--if-missing") && fs.existsSync(OUT_FILE)) {
    console.log(`[fetch-catalogue] ${path.relative(process.cwd(), OUT_FILE)} exists, skipped (--if-missing)`);
    return;
  }
  loadEnvLocal();

  // Imported after the env is loaded.
  const { restConfig, listAll, getDocument, val } = await import("../lib/catalogue/firestore-rest");
  const { toProduct, assignSlugs, sortForDisplay, maxDocTimestamp, normTsMicro, slugify } = await import("../lib/catalogue/normalize");
  const { fileToWire } = await import("../lib/catalogue/wire");
  const { CATEGORY_ORDER } = await import("../lib/catalogue/categories");

  const cfg = restConfig();
  console.log(`[fetch-catalogue] Firestore host: ${cfg.host}  project: ${cfg.projectId}${cfg.emulator ? "  (EMULATOR)" : ""}`);

  // meta/catalogue first: a product write that lands after this read is newer than the baseline,
  // so the browser's delta query still finds it.
  const meta = await getDocument("meta/catalogue");
  const metaVersion = meta ? normTsMicro(val(meta.fields?.version)) : null;

  const docs = await listAll("catlogue");
  if (docs.length === 0) throw new Error("0 products came back");

  const raw = docs.map(toProduct);
  const empty = raw.filter((p) => !p.name.trim());
  if (empty.length) throw new Error(`Products with an empty name: ${empty.map((p) => p.id).join(", ")}`);

  const products = sortForDisplay(assignSlugs(raw)); // assignSlugs throws on a surviving clash
  const snapshotAt = maxDocTimestamp(docs, metaVersion ?? "");
  if (!snapshotAt) throw new Error("No server timestamp found in the data");

  const file = { snapshotAt, builtAt: new Date().toISOString(), products };
  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(fileToWire(file)));

  // ---- Report ----
  const companies = new Set(products.map((p) => p.companySlug).filter(Boolean));
  console.log(`[fetch-catalogue] products: ${products.length}  popular: ${products.filter((p) => p.isPopular).length}  companies: ${companies.size}`);
  console.log(`[fetch-catalogue] meta/catalogue: ${meta ? `version ${metaVersion}` : "404 (not created yet)"}  snapshotAt: ${snapshotAt}`);
  console.log(`[fetch-catalogue] per category: ${CATEGORY_ORDER.map((c) => `${c} ${products.filter((p) => p.category === c).length}`).join(", ")}`);
  const suffixed = products.filter((p) => p.slug !== slugify(p.name));
  console.log(`[fetch-catalogue] slugs with an id suffix (${suffixed.length}): ${suffixed.map((p) => p.slug).join(", ") || "none"}`);
  const noImage = products.filter((p) => !p.imageUrl);
  console.log(`[fetch-catalogue] without an image (${noImage.length}): ${noImage.map((p) => p.name).join(" | ") || "none"}`);
  const otherForms = new Map<string, number>();
  for (const p of products) if (p.category === "other") otherForms.set(p.form, (otherForms.get(p.form) ?? 0) + 1);
  console.log(
    `[fetch-catalogue] forms that fall into "other" (${otherForms.size}): ${
      [...otherForms.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([f, n]) => `${JSON.stringify(f)} ×${n}`)
        .join(", ") || "none"
    }`,
  );
  console.log(`[fetch-catalogue] wrote ${path.relative(process.cwd(), OUT_FILE)} (${(fs.statSync(OUT_FILE).size / 1024).toFixed(0)} KB)`);

}

main().catch((err) => {
  console.error(`[fetch-catalogue] FAILED: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});

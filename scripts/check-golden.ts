// Golden tests: the OLD code (copied verbatim from legacy/) against the new code.
// Sections: order (live data, read-only), message, freshness, parser. Exit 1 on any failure.
import { loadEnvLocal } from "./env";

loadEnvLocal();

type Section = { name: string; run: () => Promise<string | void> | string | void };
const sections: Section[] = [];
const section = (name: string, run: Section["run"]) => sections.push({ name, run });

function assertEqual(actual: unknown, expected: unknown, what: string) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${what}\n    expected: ${e.slice(0, 400)}\n    actual:   ${a.slice(0, 400)}`);
}

/* ===================================================================================================
   order — legacy/product.js getCategoryOrder + Array.prototype.sort over the Firestore (id) order
   =================================================================================================== */
section("order", async () => {
  const { listAll, docId, val } = await import("../lib/catalogue/firestore-rest");
  const { toProduct, sortForDisplay } = await import("../lib/catalogue/normalize");

  // ---- OLD (verbatim from legacy/product.js) ----
  const CATEGORY_MAP: Record<string, string[]> = {
    tablet: ["tablet", "tablets","tab"],
    capsule: ["capsule", "capsules","caps"],
    liquid: ["syrup", "dry syrup", "suspension", "suspensions", "drops", "solution", "bottol", "nasal spray", "bottols", "syrups", "solutions", "drop", "spray"],
    "cream-gel": ["cream", "gel", "tube", "soap", "tubes", "tub"],
    injection: ["injection", "infusion", "ampoules", "vaccine", "respules", "injections", "infusions", "vaccines"],
    "powder-sachet": ["powder", "sachet", "pack", "powders", "schets", "packs"],
  };
  const CATEGORY_ORDER = ["tablet", "capsule", "liquid", "cream-gel", "injection", "powder-sachet", "other"];
  function getCategoryOrder(form: unknown) {
    const f = ((form as string) || "").toLowerCase();
    for (let i = 0; i < CATEGORY_ORDER.length; i++) {
      const cat = CATEGORY_ORDER[i];
      if (cat === "other") continue;
      if ((CATEGORY_MAP[cat] || []).includes(f)) return i;
    }
    // "other" is last
    return CATEGORY_ORDER.length - 1;
  }
  // ---- end OLD ----

  const docs = await listAll("catlogue"); // Firestore order = document id ascending
  const oldProducts = docs.map((d) => ({ id: docId(d), form: val(d.fields?.form) }));
  oldProducts.sort((a, b) => getCategoryOrder(a.form) - getCategoryOrder(b.form));

  const newProducts = sortForDisplay([...docs].reverse().map(toProduct)); // reversed: the new code must not rely on input order

  assertEqual(
    newProducts.map((p) => p.id),
    oldProducts.map((p) => p.id),
    "display order differs",
  );
  return `${docs.length} products`;
});

/* =================================================================================================== */
const only = process.argv.slice(2);
let failed = 0;
for (const s of sections) {
  if (only.length && !only.includes(s.name)) continue;
  try {
    const note = await s.run();
    console.log(`${s.name}: OK${note ? `  (${note})` : ""}`);
  } catch (err) {
    failed++;
    console.log(`${s.name}: FAIL\n  ${err instanceof Error ? err.message : String(err)}`);
  }
}
if (failed) process.exit(1);

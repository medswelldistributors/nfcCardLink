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

/* ===================================================================================================
   message — the WhatsApp text and URL must be byte-identical to legacy/product.js for the same cart
   =================================================================================================== */
section("message", async () => {
  const { buildOrderMessage, whatsappUrl, addItem, updateItem } = await import("../lib/cart");
  type Details = { quantity: number; unit: string };

  // ---- OLD (verbatim from legacy/product.js, submit-order-btn click handler) ----
  function oldMessage(selectedProducts: { forEach: (cb: (details: Details, productName: string) => void) => void }) {
    let message = "Hello MedsWell! I would like to place an order for:\n\n";
    selectedProducts.forEach((details, productName) => {
      message += `- ${productName}: ${details.quantity} ${details.unit}(s)\n`;
    });
    const whatsappNumber = "919904685222";
    const whatsappURL = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
    return { message, whatsappURL };
  }
  // ---- end OLD ----

  type Tick = { id: string; name: string; unit: string; quantity: number };
  const cases: { name: string; ticks: Tick[]; edits?: { id: string; quantity?: number; unit?: string }[]; mapLike?: boolean }[] = [
    { name: "one item", ticks: [{ id: "a", name: "Dolo 650", unit: "PCS", quantity: 1 }] },
    {
      name: "three items in tick order",
      ticks: [
        { id: "c", name: "Telistar-AM", unit: "PCS", quantity: 1 },
        { id: "a", name: "Febutax-40 (10tab)", unit: "PCS", quantity: 1 },
        { id: "b", name: "Cheston Cold (10tab)", unit: "BOX", quantity: 1 },
      ],
      edits: [
        { id: "a", quantity: 3 },
        { id: "c", unit: "BOX" },
      ],
    },
    { name: "a unit with a space", ticks: [{ id: "d", name: "Domipen (10tab)", unit: "10 Tablets", quantity: 2 }] },
    { name: "a name with ( ) & % +", ticks: [{ id: "h", name: "Hydrogen Peroxide Solution (400ml) & 5% + more", unit: "PCS", quantity: 4 }] },
    {
      name: "the two Venolok products, as two separate lines",
      ticks: [
        { id: "OsMmqxhzkbN7zWu2VryV", name: "VENOLOK", unit: "PCS", quantity: 1 },
        { id: "AOP6DEmQ6tOMajkQT6Lf", name: "VENOLOK", unit: "BOX", quantity: 2 },
      ],
      mapLike: true, // the old Map was keyed by name and could not hold both; run the old loop over a list of entries
    },
  ];

  for (const c of cases) {
    // new cart
    let items: Tick[] = [];
    for (const t of c.ticks) items = addItem(items, t);
    for (const e of c.edits ?? []) items = updateItem(items, e.id, e);
    const newMsg = buildOrderMessage(items);
    const newUrl = whatsappUrl(newMsg);

    // old cart: Map insertion order = tick order; edits change values in place
    const entries: [string, Details][] = c.ticks.map((t) => [t.name, { quantity: t.quantity, unit: t.unit }]);
    for (const e of c.edits ?? []) {
      const name = c.ticks.find((t) => t.id === e.id)!.name;
      const d = entries.find(([n]) => n === name)![1];
      if (e.quantity !== undefined) d.quantity = e.quantity;
      if (e.unit !== undefined) d.unit = e.unit;
    }
    const old = c.mapLike ? oldMessage({ forEach: (cb) => entries.forEach(([k, v]) => cb(v, k)) }) : oldMessage(new Map(entries));

    assertEqual(newMsg, old.message, `message differs: ${c.name}`);
    assertEqual(newUrl, old.whatsappURL, `URL differs: ${c.name}`);
    if (c.mapLike && newMsg.split("\n").filter((l) => l.startsWith("- ")).length !== 2) throw new Error("Venolok: expected two lines");
  }
  return `${cases.length} carts`;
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

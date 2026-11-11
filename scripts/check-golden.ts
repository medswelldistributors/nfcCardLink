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

/* ===================================================================================================
   freshness — merge(snapshot, meta, deltas) and the meta/delta decision, on fixtures (no network)
   =================================================================================================== */
section("freshness", async () => {
  const { freshen, merge } = await import("../lib/catalogue/freshness");
  const { toProduct, assignSlugs, sortForDisplay } = await import("../lib/catalogue/normalize");
  type RestDoc = import("../lib/catalogue/firestore-rest").RestDoc;
  type Meta = import("../lib/catalogue/freshness").Meta;
  type CatalogueFile = import("../lib/catalogue/types").CatalogueFile;

  const T = "2026-11-01T00:00:00.000000Z";
  const BEFORE = "2026-10-01T10:00:00Z";
  const AFTER = "2026-11-05T12:00:00.123456Z";
  const doc = (id: string, name: string, form: string, rate: number, createdAt: string, updatedAt?: string): RestDoc => ({
    name: `projects/demo-medswell/databases/(default)/documents/catlogue/${id}`,
    fields: {
      name: { stringValue: name },
      companyName: { stringValue: "ACME" },
      content: { stringValue: "Paracetamol" },
      form: { stringValue: form },
      mg: { stringValue: "500mg" },
      mrp: { integerValue: "40" },
      rate: { doubleValue: rate },
      unitOfSale: { stringValue: "PCS|BOX" },
      unitName: { stringValue: "Strip" },
      imageUrl: { nullValue: null },
      createdAt: { timestampValue: createdAt },
      ...(updatedAt ? { updatedAt: { timestampValue: updatedAt } } : {}),
    },
  });
  const base = [
    doc("A1", "Alpha Tab", "Tablet", 10, BEFORE),
    doc("B2", "Beta Syrup", "Syrup", 20, BEFORE),
    doc("C3", "Venolok", "Injection", 30, BEFORE),
    doc("D4", "Delta Cream", "Cream", 40, BEFORE),
    doc("E5", "Echo Caps", "Capsule", 50, BEFORE),
  ];
  const snapshot = (): CatalogueFile => ({ snapshotAt: T, builtAt: T, products: sortForDisplay(assignSlugs(base.map(toProduct))) });
  const ids = (f: CatalogueFile) => f.products.map((p) => p.id);
  const fake = (meta: Meta | Error, created: RestDoc[] = [], updated: RestDoc[] = []) => {
    const calls = { meta: 0, query: 0 };
    return {
      calls,
      io: {
        getMeta: async () => {
          calls.meta++;
          if (meta instanceof Error) throw meta;
          return meta;
        },
        runQuery: async (field: "createdAt" | "updatedAt") => {
          calls.query++;
          return field === "createdAt" ? created : updated;
        },
      },
    };
  };
  const check = (cond: unknown, what: string) => {
    if (!cond) throw new Error(what);
  };

  // (a) meta 404 → the deltas are applied
  {
    const s = snapshot();
    const { io, calls } = fake(null, [doc("F6", "Foxtrot Tab", "Tablet", 60, AFTER)]);
    const { file } = await freshen(s, io);
    check(calls.query === 2, `(a) expected 2 queries, got ${calls.query}`);
    check(file.products.some((p) => p.id === "F6"), "(a) new product not added");
  }
  // (b) version <= T → no queries are made
  {
    const s = snapshot();
    const { io, calls } = fake({ version: T, deletedIds: [] });
    const { file } = await freshen(s, io);
    check(calls.meta === 1 && calls.query === 0, `(b) expected 1 meta read and 0 queries, got ${calls.meta}/${calls.query}`);
    check(file === s, "(b) snapshot should be returned unchanged");
  }
  // (c) an updated rate → the product is replaced in place
  {
    const s = snapshot();
    const before = ids(s);
    const { io } = fake({ version: AFTER, deletedIds: [] }, [], [doc("B2", "Beta Syrup", "Syrup", 99, BEFORE, AFTER)]);
    const { file } = await freshen(s, io);
    assertEqual(ids(file), before, "(c) order changed");
    check(file.products.find((p) => p.id === "B2")!.rate === 99, "(c) rate not updated");
    check(file.products.length === s.products.length, "(c) count changed");
  }
  // (d) a new product → added, with its slug and display position
  {
    const s = snapshot();
    const { io } = fake({ version: AFTER, deletedIds: [] }, [doc("B0", "Bravo Drops", "Drops", 5, AFTER)]);
    const { file } = await freshen(s, io);
    const p = file.products.find((x) => x.id === "B0");
    check(p && p.slug === "bravo-drops", `(d) slug: ${p?.slug}`);
    // liquid comes after tablet and capsule; within liquid, id order: "B0" < "B2"
    assertEqual(ids(file), ["A1", "E5", "B0", "B2", "D4", "C3"], "(d) display position");
  }
  // (e) a deletedIds entry → removed (also when version <= T, without queries)
  {
    const s = snapshot();
    const { io, calls } = fake({ version: T, deletedIds: ["D4", "not-in-list"] });
    const { file } = await freshen(s, io);
    check(calls.query === 0, "(e) no queries expected");
    check(!file.products.some((p) => p.id === "D4") && file.products.length === s.products.length - 1, "(e) D4 not removed");
  }
  // (f) a network error → the snapshot is unchanged
  {
    const s = snapshot();
    const { io, calls } = fake(new Error("offline"));
    const { file } = await freshen(s, io);
    check(file === s && calls.query === 0, "(f) snapshot changed on a network error");
  }
  // (g) a new product named like an existing one → it gets the id suffix, and the old product keeps its slug
  {
    const s = snapshot();
    const { io } = fake({ version: AFTER, deletedIds: [] }, [doc("XyZ987abc", "VENOLOK", "Injection", 31, AFTER)]);
    const { file } = await freshen(s, io);
    check(file.products.find((p) => p.id === "C3")!.slug === "venolok", "(g) the old product lost its slug");
    check(file.products.find((p) => p.id === "XyZ987abc")!.slug === "venolok-xyz987", `(g) new slug: ${file.products.find((p) => p.id === "XyZ987abc")?.slug}`);
  }
  // merge() is pure: the snapshot object is never mutated
  {
    const s = snapshot();
    const copy = JSON.stringify(s);
    merge(s, { version: AFTER, deletedIds: ["A1"] }, [toProduct(doc("Z9", "Zulu", "Tablet", 1, AFTER))]);
    check(JSON.stringify(s) === copy, "merge mutated its input");
  }
  return "7 cases";
});

/* ===================================================================================================
   parser — legacy/helper.js parseBulkProducts vs lib/parse-bulk.ts on the same text
   =================================================================================================== */
section("parser", async () => {
  const { parseBulkProducts } = await import("../lib/parse-bulk");

  // ---- OLD (verbatim from legacy/helper.js) ----
  /* eslint-disable */
  // @ts-nocheck
  function oldParseBulkProducts(rawText: any) {
    if (!rawText || typeof rawText !== "string") return [];

    const productBlocks = rawText.trim().split(/\n\s*\n/); // product separator

    return productBlocks
      .map((block: string, index: number) => {
        const lines = block.split("\n").map((line) => line.trim());

        // Remove trailing empty lines only
        while (lines.length && lines[lines.length - 1] === "") {
          lines.pop();
        }

        // Required fields count = 9 (including companyName)
        if (lines.length < 9) {
          console.warn(`❌ Product ${index + 1} skipped: missing required fields (need 9 lines)`);
          return null;
        }

        const [
          name,
          companyName,
          content,
          form,
          mg,
          mrp,
          rate,
          unitOfSale,
          unitName,
          imageUrl, // optional
        ] = lines;

        return {
          id: name.toLowerCase().replace(/\s+/g, ""),
          name,
          companyName,
          content,
          form,
          mg,
          mrp: mrp && mrp.trim() !== "-" ? Number(mrp) : null,
          rate: rate && rate.trim() !== "-" ? Number(rate) : null,
          unitOfSale: "PCS|BOX",
          unitName,
          imageUrl: imageUrl || null, // ✅ safe default
        };
      })
      .filter(Boolean);
  }
  /* eslint-enable */
  // ---- end OLD ----

  const README = ["Dolo 650", "Micro Labs", "Paracetamol", "Tablet", "650mg", "35", "28", "Strip", "Tablet", "https://example.com/dolo.jpg", "", "Crocin Advance", "GSK", "Paracetamol", "Tablet", "500mg", "25", "20", "Box", "Tablet"].join("\n");
  const EIGHT = ["Short One", "Co", "Content", "Tablet", "5mg", "10", "8", "Strip"].join("\n") + "\n\n" + ["Full One", "Co", "Content", "Tablet", "5mg", "10", "8", "Strip", "Tablet"].join("\n");
  const DASH = ["Ozole-D", "Abbott", "Omeprazole and Domperidone", "Capsules", "20 mg + 10 mg", "-", "-", "15 Capsules", "Strip", "https://example.com/ozole.jpg"].join("\n");
  const CRLF = "\r\n\r\n" + README.replace(/\n/g, "\r\n").replace("\r\n\r\n", "\r\n\r\n\r\n   \r\n") + "\r\n\r\n\r\n";
  const fixtures: [string, string, number][] = [
    ["README example", README, 2],
    ["8-line block skipped", EIGHT, 1],
    ["'-' as mrp", DASH, 1],
    ["CRLF + extra blank lines", CRLF, 2],
  ];

  const warn = console.warn;
  console.warn = () => {}; // both parsers log skipped blocks
  try {
    for (const [name, text, expected] of fixtures) {
      const a = parseBulkProducts(text);
      const b = oldParseBulkProducts(text);
      assertEqual(a, b, `parser differs: ${name}`);
      if (a.length !== expected) throw new Error(`${name}: expected ${expected} products, got ${a.length}`);
    }
  } finally {
    console.warn = warn;
  }
  if (parseBulkProducts(DASH)[0].mrp !== null) throw new Error("'-' must parse to null");
  return `${fixtures.length} fixtures`;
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

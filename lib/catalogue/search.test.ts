// Search tests: `npm test`. Node's built-in runner through tsx; no network, no Firestore.
// The real-catalogue tests read public/data/catalogue.json (written by the last build or `npm run dev`); without
// that file they are skipped, and the fixture tests still run.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { buildSearchIndex, editDistance, expandShortForms, fold, normalize, rankProducts, searchProducts, type MatchTier } from "./search";
import type { Product } from "./types";
import { fileFromWire, type CatalogueWireFile } from "./wire";

// ---------------------------------------------------------------------------------------------------------------
// Data

const DATA = path.join(process.cwd(), "public", "data", "catalogue.json");
const catalogue: Product[] | null = fs.existsSync(DATA) ? fileFromWire(JSON.parse(fs.readFileSync(DATA, "utf8")) as CatalogueWireFile).products : null;
const NO_DATA = catalogue ? false : "public/data/catalogue.json is missing (run the dev server or a build once)";
const index = catalogue ? buildSearchIndex(catalogue) : null;
const products = catalogue ?? [];

const byName = (name: string) => {
  const p = products.find((x) => x.name === name);
  assert.ok(p, `test data: no product named ${JSON.stringify(name)}`);
  return p;
};

/** The search before this change: the whole lowercased query inside name, content or company. */
const legacyFilter = (list: Product[], query: string) => {
  const term = query.trim().toLowerCase();
  return list.filter((p) => p.name.toLowerCase().includes(term) || p.content.toLowerCase().includes(term) || p.companyName.toLowerCase().includes(term));
};

/** Every word of a product's three fields, as the index sees them ("10tab" also gives "10" and "tab"). */
const wordsOf = (p: Product) =>
  [p.name, p.content, p.companyName].flatMap((t) => normalize(t).split(" ")).flatMap((w) => [w, ...(w.match(/[a-z]+|[0-9]+/g) ?? [])]);

// ---------------------------------------------------------------------------------------------------------------
// Rows: query → a product that must appear, and the tier it must land in.

type Row = { query: string; expect: string; tier: MatchTier };

const ROWS: Row[] = [
  { query: "droziver 80", expect: "Droziver-80 (10tab)", tier: "starts" },
  { query: "droziver80", expect: "Droziver-80 (10tab)", tier: "starts" },
  { query: "panvued", expect: "Panvue D (10tab)", tier: "starts" },
  { query: "Panvue D (10tab)", expect: "Panvue D (10tab)", tier: "exact" },
  { query: "amoxicillin", expect: "Co-Symoxyl 625 (10tab)", tier: "typo" }, // content: Amoxycillin and …
  { query: "sulfate", expect: "Salmo-4mg tab", tier: "typo" }, // content: Salbutamol Sulphate
  { query: "pantaprazole", expect: "Panvue D (10tab)", tier: "typo" }, // content: Pantoprazole & Domperidone
  { query: "domperidone pantoprazole", expect: "Panvue D (10tab)", tier: "word" },
  { query: "pantop", expect: "Panvue D (10tab)", tier: "word" },
  { query: "PANTOPRAZOLE", expect: "Panvue D (10tab)", tier: "word" },
  { query: "prazole", expect: "Panvue D (10tab)", tier: "part" }, // the old search found it; it still must
];

// Real customer misspellings: add a row for each one that comes in. Every row must keep passing.
// The first rows are common medicine misspellings, checked against the catalogue.
const CUSTOMER_ROWS: Row[] = [
  { query: "cetrizine", expect: "Cetcip (10tab)", tier: "typo" }, // Cetirizine
  { query: "paracitamol", expect: "Paracetamol loose (500mg)", tier: "typo" },
  { query: "azithromicin", expect: "Azicip 500 (3tab) (9Box+1Box Free)", tier: "typo" }, // Azithromycin
];

describe("rows: query → product and tier", { skip: NO_DATA }, () => {
  for (const row of [...ROWS, ...CUSTOMER_ROWS]) {
    test(`${JSON.stringify(row.query)} → ${row.expect} (${row.tier})`, () => {
      const hit = rankProducts(index!, row.query).find((r) => r.product.name === row.expect);
      assert.ok(hit, "not found");
      assert.equal(hit.tier, row.tier);
      const { strict, typo } = searchProducts(index!, row.query);
      assert.ok((row.tier === "typo" ? typo : strict).includes(hit.product), `not in the ${row.tier === "typo" ? "typo" : "strict"} list`);
    });
  }
});

// ---------------------------------------------------------------------------------------------------------------

describe("whole groups (nothing missed)", { skip: NO_DATA }, () => {
  for (const [query, word] of [
    ["pcm", "paracetamol"],
    ["syp", "syrup"],
  ]) {
    test(`${query} → every product with "${word}" in name, content or company, as strict results`, () => {
      const want = products.filter((p) => `${p.name} ${p.content} ${p.companyName}`.toLowerCase().includes(word));
      assert.ok(want.length > 0);
      const { strict } = searchProducts(index!, query);
      for (const p of want) assert.ok(strict.includes(p), p.name);
    });
  }

  test("upper case gives the same results as lower case", () => {
    for (const q of ["PANTOPRAZOLE", "Droziver 80", "PCM", "Sulfate"]) assert.deepEqual(rankProducts(index!, q), rankProducts(index!, q.toLowerCase()));
  });

  test("the search runs on the list it is given (a category list stays in its category)", () => {
    const liquids = products.filter((p) => p.category === "liquid");
    const { strict, typo } = searchProducts(buildSearchIndex(liquids), "paracetamol");
    assert.ok(strict.length > 0);
    for (const p of [...strict, ...typo]) assert.equal(p.category, "liquid");
  });
});

describe("short queries and numbers: exact or prefix only", { skip: NO_DATA }, () => {
  for (const q of ["ab", "d", "x", "cv", "dt", "80", "650", "5"]) {
    test(JSON.stringify(q), () => {
      const { strict, typo } = searchProducts(index!, q);
      assert.equal(typo.length, 0, "no typo results");
      for (const p of strict) {
        const ok = wordsOf(p).some((w) => w.startsWith(q)) || normalize(p.name).replace(/ /g, "").startsWith(q);
        assert.ok(ok, `${p.name} has no word starting with ${q}`);
      }
    });
  }

  test('"80" finds Droziver-80, and nothing fuzzy like 8 or 180', () => {
    const names = searchProducts(index!, "80").strict.map((p) => p.name);
    assert.ok(names.includes("Droziver-80 (10tab)"));
  });

  test("junk: abc, xyz and nonsense return (almost) nothing", () => {
    for (const q of ["abc", "xyz"]) {
      const { strict, typo } = searchProducts(index!, q);
      assert.equal(typo.length, 0, q);
      assert.ok(strict.length <= 5, `${q}: ${strict.length} results`);
    }
    for (const q of ["qqqqzzzz", "xkcdwvq", "zzzz", "zzzz 9999"]) assert.deepEqual(searchProducts(index!, q), { strict: [], typo: [] }, q);
  });
});

describe("ranking", () => {
  const mk = (name: string, content = "", companyName = ""): Product => ({
    id: name,
    slug: name,
    name,
    companyName,
    companySlug: "",
    content,
    form: "",
    mg: "",
    mrp: null,
    rate: null,
    unitOfSale: "",
    unitName: "",
    imageUrl: null,
    isPopular: false,
    category: "tablet",
    createdAt: null,
    updatedAt: null,
  });

  test("exact > starts > word (name > content > company) > part > typo", () => {
    const list = [
      mk("Delo 650"), // typo
      mk("Paradolo 650"), // part
      mk("Zeta", "", "Dolo 650 Labs"), // word, company
      mk("Calpol", "Dolo 650 equivalent"), // word, content
      mk("Mega Dolo 650"), // word, name
      mk("Dolo 650 Plus"), // starts
      mk("Dolo 650"), // exact
      mk("Unrelated", "Ibuprofen"),
    ];
    const ranked = rankProducts(buildSearchIndex(list), "dolo 650");
    assert.deepEqual(
      ranked.map((r) => `${r.product.name}: ${r.tier}/${r.field}`),
      [
        "Dolo 650: exact/name",
        "Dolo 650 Plus: starts/name",
        "Mega Dolo 650: word/name",
        "Calpol: word/content",
        "Zeta: word/company",
        "Paradolo 650: part/name",
        "Delo 650: typo/name",
      ],
    );
    const { strict, typo } = searchProducts(buildSearchIndex(list), "dolo 650");
    assert.deepEqual(typo.map((p) => p.name), ["Delo 650"]);
    assert.equal(strict.length, 6);
  });

  test("within a tier: fewer edits first, then name A–Z", () => {
    const list = [mk("Parasitamol"), mk("Paracetamal B"), mk("Paracetamal A")];
    assert.deepEqual(
      rankProducts(buildSearchIndex(list), "paracetamol").map((r) => `${r.product.name} (${r.edits})`),
      ["Paracetamal A (1)", "Paracetamal B (1)", "Parasitamol (2)"],
    );
  });

  test("an exact name always comes first (every catalogue name)", { skip: NO_DATA }, () => {
    for (const p of products) {
      const [first] = rankProducts(index!, p.name);
      assert.equal(first.tier, "exact", p.name);
      assert.equal(normalize(first.product.name), normalize(p.name), p.name);
    }
  });

  test("empty query: the whole list, in its own order", { skip: NO_DATA }, () => {
    for (const q of ["", "   "]) {
      const { strict, typo } = searchProducts(index!, q);
      assert.deepEqual(strict, products);
      assert.equal(typo.length, 0);
    }
  });
});

describe("no regressions: everything the old search found (4+ characters) is still a strict result", { skip: NO_DATA }, () => {
  test("queries taken from the catalogue itself", () => {
    const queries = new Set<string>();
    for (const p of products) {
      for (const text of [p.name, p.content, p.companyName]) {
        const t = text.trim().toLowerCase();
        if (t.length >= 4) queries.add(t);
        for (const w of t.split(/\s+/)) if (w.length >= 4) queries.add(w); // words with their symbols: "(10tab)", "d-40"
        for (let i = 0; i + 5 <= t.length; i += 7) queries.add(t.slice(i, i + 5)); // pieces across word breaks
      }
    }
    let checked = 0;
    for (const q of queries) {
      if (q.trim().length < 4) continue;
      const { strict } = searchProducts(index!, q);
      const set = new Set(strict);
      for (const p of legacyFilter(products, q)) assert.ok(set.has(p), `${JSON.stringify(q)} lost ${p.name}`);
      checked++;
    }
    assert.ok(checked > 1000, `only ${checked} queries`);
  });
});

describe("speed", { skip: NO_DATA }, () => {
  test("index once, then under 10 ms per query", () => {
    let t = performance.now();
    const ix = buildSearchIndex(products);
    const build = performance.now() - t;
    const queries = ["pantaprazole", "amoxicillin", "droziver 80", "domperidone pantoprazole", "paracitamol", "d", "ab", "syp", "cetrizine", "azithromicin xyz"];
    const times: number[] = [];
    for (let round = 0; round < 20; round++) {
      for (const q of queries) {
        t = performance.now();
        searchProducts(ix, q);
        times.push(performance.now() - t);
      }
    }
    times.sort((a, b) => a - b);
    const avg = times.reduce((s, x) => s + x, 0) / times.length;
    const p95 = times[Math.floor(times.length * 0.95)];
    console.log(`  index ${build.toFixed(1)} ms for ${products.length} products; per query avg ${avg.toFixed(2)} ms, p95 ${p95.toFixed(2)} ms`);
    assert.ok(avg < 10 && p95 < 10, `avg ${avg} ms, p95 ${p95} ms`);
  });
});

// ---------------------------------------------------------------------------------------------------------------

describe("helpers", () => {
  test("normalize", () => {
    assert.equal(normalize("Droziver-80 (10tab)"), "droziver 80 10tab");
    assert.equal(normalize("  Amoxycillin& Potassium/Clav_ulanate + X.Y, 80*15 "), "amoxycillin potassium clav ulanate x y 80 15");
  });

  test("fold: sound-alike spellings meet, digits stay", () => {
    assert.equal(fold("amoxicillin"), fold("amoxycillin"));
    assert.equal(fold("sulphate"), fold("sulfate"));
    assert.equal(fold("guaiphenesin"), fold("guaifenesin"));
    assert.equal(fold("100"), "100");
    assert.notEqual(fold("chlor"), fold("klor"));
  });

  test("editDistance (transposition = 1, prefix mode, early stop)", () => {
    assert.equal(editDistance("ab", "ba"), 1);
    assert.equal(editDistance("pantaprazole", "pantoprazole"), 1);
    assert.equal(editDistance("paracetmaol", "paracetamol"), 1);
    assert.equal(editDistance("kitten", "sitting"), 3);
    assert.equal(editDistance("panta", "pantoprazole", 1, true), 1);
    assert.equal(editDistance("panta", "pantoprazole", 1), 2); // over max → max + 1
    assert.equal(editDistance("", "abc"), 3);
    assert.equal(editDistance("", "abc", 5, true), 0);
  });

  test("expandShortForms: whole words only", () => {
    assert.deepEqual(expandShortForms("pcm"), ["pcm", "paracetamol"]);
    assert.deepEqual(expandShortForms("tab"), ["tab", "tablet", "tablets"]);
    assert.deepEqual(expandShortForms("pcmx"), ["pcmx"]);
    assert.deepEqual(expandShortForms("constructor"), ["constructor"]);
  });
});

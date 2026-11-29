// REST doc → Product, slugs (D3) and display order (3.3). Runs at build time AND in the browser, so a product
// added after the build gets the same slug in the browser that the next build will give it.
import { categoryIndex, categoryOf } from "./categories";
import { docId, val, type RestDoc } from "./firestore-rest";
import type { Product } from "./types";

const slugifyRaw = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const slugify = (s: string) => slugifyRaw(s) || "product";

/** The same company always maps to one slug. "" when the name has no letters or digits (no company page). */
export const companySlugOf = (companyName: string) => (companyName.trim() ? slugifyRaw(companyName.trim().toUpperCase()) : "");

/**
 * Freshness baseline format. Firestore timestamps carry microseconds: keep a fixed 6-digit fraction so that
 * plain string comparison orders them correctly and a runQuery with this value loses no precision.
 */
export function normTsMicro(s: unknown): string | null {
  if (typeof s !== "string" || !s) return null;
  const m = /^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)(?:\.(\d+))?Z$/.exec(s);
  if (m) return `${m[1]}.${(m[2] ?? "").padEnd(6, "0").slice(0, 6)}Z`;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().replace(/\.(\d{3})Z$/, ".$1000Z");
}

/** Product timestamps: whole seconds, fixed width ("2026-05-25T04:06:12Z"). Enough for slug order and lastmod. */
export function normTs(s: unknown): string | null {
  const micro = normTsMicro(s);
  return micro ? `${micro.slice(0, 19)}Z` : null;
}

const str = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));
const num = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v)) ? Number(v) : null;

/** REST document → Product (slug still empty; assignSlugs fills it). */
export function toProduct(doc: RestDoc): Product {
  const f = doc.fields ?? {};
  const g = (k: string) => val(f[k]);
  const companyName = str(g("companyName"));
  const form = str(g("form"));
  const imageUrl = str(g("imageUrl"));
  return {
    id: docId(doc),
    slug: "",
    name: str(g("name")),
    companyName,
    companySlug: companySlugOf(companyName),
    content: str(g("content")),
    form,
    mg: str(g("mg")),
    mrp: num(g("mrp")),
    rate: num(g("rate")),
    unitOfSale: str(g("unitOfSale")),
    unitName: str(g("unitName")),
    imageUrl: imageUrl ? imageUrl : null,
    isPopular: g("isPopular") === true,
    category: categoryOf(form),
    createdAt: normTs(g("createdAt")),
    updatedAt: normTs(g("updatedAt")),
  };
}

/** Byte-order compare, the way Firestore orders document ids (never localeCompare). */
export const byteCompare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * D3. Oldest first (createdAt ?? "", then id): the first product to want a base slug gets it; each later one
 * gets `${base}-${first 6 chars of its id, lowercased}`. If that is taken too, throw (the build fails).
 * Returns new objects; does not mutate the input.
 */
export function assignSlugs(products: Product[]): Product[] {
  const order = [...products].sort((a, b) => byteCompare(a.createdAt ?? "", b.createdAt ?? "") || byteCompare(a.id, b.id));
  const taken = new Set<string>();
  const slugById = new Map<string, string>();
  for (const p of order) {
    const base = slugify(p.name);
    let slug = base;
    if (taken.has(slug)) {
      slug = `${base}-${p.id.slice(0, 6).toLowerCase()}`;
      if (taken.has(slug)) throw new Error(`Slug clash that the id suffix cannot fix: "${slug}" (product ${p.id})`);
    }
    taken.add(slug);
    slugById.set(p.id, slug);
  }
  return products.map((p) => ({ ...p, slug: slugById.get(p.id)! }));
}

/** 3.3: document id ascending (byte order), then a stable sort by category index. */
export function sortForDisplay(products: Product[]): Product[] {
  return [...products].sort((a, b) => byteCompare(a.id, b.id)).sort((a, b) => categoryIndex(a.category) - categoryIndex(b.category));
}

/** The freshness baseline: the newest createdAt/updatedAt in raw REST docs, at full precision. */
export const maxDocTimestamp = (docs: RestDoc[], start = "") =>
  docs.reduce((m, d) => {
    for (const k of ["createdAt", "updatedAt"]) {
      const t = normTsMicro(val(d.fields?.[k]));
      if (t && t > m) m = t;
    }
    return m;
  }, start);

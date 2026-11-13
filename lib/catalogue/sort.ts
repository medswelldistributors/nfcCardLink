// The listing's "Sort by" orders. Runs in the browser on the whole (category) list; "" keeps the display order (3.3).
import type { Product } from "./types";

export type SortKey = "" | "name" | "composition" | "company";

/** Dropdown order and labels. The key is also the ?sort= value. */
export const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: "", label: "Default" },
  { key: "name", label: "Medicine name (A–Z)" },
  { key: "composition", label: "Composition (A–Z)" },
  { key: "company", label: "Company name (A–Z)" },
];

export const isSortKey = (s: string): s is SortKey => SORT_OPTIONS.some((o) => o.key === s);

// Case-insensitive, and "Dolo 500" before "Dolo 650" before "Dolo 1000".
const collator = new Intl.Collator("en", { sensitivity: "base", numeric: true });

/** Blank: no letter or digit at all ("", "-", "--" are how the data marks a missing composition or company). */
const blank = (s: string) => !/[\p{L}\p{N}]/u.test(s);

/** Blank values go last, so products with no composition or company don't fill the top of the list. */
function compareText(a: string, b: string) {
  const x = blank(a);
  const y = blank(b);
  if (x || y) return x === y ? 0 : x ? 1 : -1;
  return collator.compare(a.trim(), b.trim());
}

const FIELD: Record<Exclude<SortKey, "">, (p: Product) => string> = {
  name: (p) => p.name,
  composition: (p) => p.content,
  company: (p) => p.companyName,
};

/** A sorted copy. Ties fall back to the medicine name, then to the display order (the sort is stable). */
export function sortProducts(list: Product[], key: SortKey): Product[] {
  if (!key) return list;
  const field = FIELD[key];
  return [...list].sort((a, b) => compareText(field(a), field(b)) || (key === "name" ? 0 : compareText(a.name, b.name)));
}

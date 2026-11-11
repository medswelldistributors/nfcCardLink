import type { CategoryKey, Product } from "./types";

/** D6: name, content and companyName, against the lowercased, trimmed query. Category from the route. */
export function filter(list: Product[], { category, query }: { category?: CategoryKey | null; query?: string }): Product[] {
  const term = (query ?? "").trim().toLowerCase();
  return list.filter(
    (p) =>
      (!category || p.category === category) &&
      (!term || p.name.toLowerCase().includes(term) || p.content.toLowerCase().includes(term) || p.companyName.toLowerCase().includes(term)),
  );
}

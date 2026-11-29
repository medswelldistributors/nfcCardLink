import type { Product } from "./types";

const hasText = (s: string) => /[a-z0-9]/i.test(s);

/** 6.1: up to 8 from the same company, then up to 8 with the same content; never the product itself. */
export function relatedProducts(all: Product[], p: Product): { company: Product[]; content: Product[] } {
  const company = p.companySlug ? all.filter((x) => x.id !== p.id && x.companySlug === p.companySlug).slice(0, 8) : [];
  const key = p.content.trim().toLowerCase();
  const taken = new Set(company.map((x) => x.id));
  const content = hasText(key) ? all.filter((x) => x.id !== p.id && !taken.has(x.id) && x.content.trim().toLowerCase() === key).slice(0, 8) : [];
  return { company, content };
}

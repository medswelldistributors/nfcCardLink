// BUILD TIME ONLY. Import from server components (pages, layouts, generateStaticParams, generateMetadata),
// never from a "use client" file: it reads the file system.
import fs from "node:fs";
import path from "node:path";
import { PAGE_SIZE } from "@/lib/site";
import { byteCompare } from "./normalize";
import type { CatalogueFile, CategoryKey, Company, Product } from "./types";
import { fileFromWire, type CatalogueWireFile } from "./wire";

let cache: CatalogueFile | null = null;
let companyCache: Company[] | null = null;

function load(): CatalogueFile {
  if (!cache) {
    const file = path.join(process.cwd(), "public", "data", "catalogue.json");
    cache = fileFromWire(JSON.parse(fs.readFileSync(file, "utf8")) as CatalogueWireFile);
  }
  return cache;
}

export const catalogueFile = () => load();
export const all = (): Product[] => load().products;
export const byCategory = (key: CategoryKey): Product[] => all().filter((p) => p.category === key);
export const bySlug = (slug: string): Product | undefined => all().find((p) => p.slug === slug);
export const byCompany = (slug: string): Product[] => all().filter((p) => p.companySlug === slug);

/** Every company (by companySlug), A–Z. The display name is the most used spelling. */
export function companies(): Company[] {
  if (companyCache) return companyCache;
  const groups = new Map<string, { names: Map<string, number>; count: number }>();
  for (const p of all()) {
    if (!p.companySlug) continue;
    const g = groups.get(p.companySlug) ?? { names: new Map(), count: 0 };
    const n = p.companyName.trim();
    g.names.set(n, (g.names.get(n) ?? 0) + 1);
    g.count++;
    groups.set(p.companySlug, g);
  }
  companyCache = [...groups.entries()]
    .map(([slug, g]) => ({ slug, name: [...g.names.entries()].sort((a, b) => b[1] - a[1])[0][0], count: g.count }))
    .sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }) || byteCompare(a.slug, b.slug));
  return companyCache;
}

export const companyBySlug = (slug: string) => companies().find((c) => c.slug === slug);

export const pageCount = (list: Product[]) => Math.max(1, Math.ceil(list.length / PAGE_SIZE));
export const pageOf = (list: Product[], n: number) => list.slice((n - 1) * PAGE_SIZE, n * PAGE_SIZE);

// The served file (public/data/catalogue.json) is a lean form of CatalogueFile: derived fields are recomputed
// on load, default values are left out, and product timestamps travel as epoch seconds.
import { categoryOf } from "./categories";
import { companySlugOf } from "./normalize";
import type { CatalogueFile, Product } from "./types";

export type WireProduct = {
  id: string;
  slug: string;
  name: string;
  companyName?: string;
  content?: string;
  form?: string;
  mg?: string;
  mrp?: number;
  rate?: number;
  unitOfSale?: string;
  unitName?: string;
  imageUrl?: string;
  isPopular?: true;
  createdAt?: number;
  updatedAt?: number;
};

export type CatalogueWireFile = { snapshotAt: string; builtAt: string; products: WireProduct[] };

const toEpoch = (iso: string | null) => (iso ? Math.floor(Date.parse(iso) / 1000) : undefined);
const fromEpoch = (s: number | undefined) => (typeof s === "number" ? new Date(s * 1000).toISOString().replace(/\.\d{3}Z$/, "Z") : null);

export function toWire(p: Product): WireProduct {
  const w: WireProduct = { id: p.id, slug: p.slug, name: p.name };
  if (p.companyName) w.companyName = p.companyName;
  if (p.content) w.content = p.content;
  if (p.form) w.form = p.form;
  if (p.mg) w.mg = p.mg;
  if (p.mrp !== null) w.mrp = p.mrp;
  if (p.rate !== null) w.rate = p.rate;
  if (p.unitOfSale) w.unitOfSale = p.unitOfSale;
  if (p.unitName) w.unitName = p.unitName;
  if (p.imageUrl) w.imageUrl = p.imageUrl;
  if (p.isPopular) w.isPopular = true;
  const c = toEpoch(p.createdAt);
  const u = toEpoch(p.updatedAt);
  if (c !== undefined) w.createdAt = c;
  if (u !== undefined) w.updatedAt = u;
  return w;
}

export function fromWire(w: WireProduct): Product {
  const companyName = w.companyName ?? "";
  const form = w.form ?? "";
  return {
    id: w.id,
    slug: w.slug,
    name: w.name,
    companyName,
    companySlug: companySlugOf(companyName),
    content: w.content ?? "",
    form,
    mg: w.mg ?? "",
    mrp: w.mrp ?? null,
    rate: w.rate ?? null,
    unitOfSale: w.unitOfSale ?? "",
    unitName: w.unitName ?? "",
    imageUrl: w.imageUrl ?? null,
    isPopular: w.isPopular === true,
    category: categoryOf(form),
    createdAt: fromEpoch(w.createdAt),
    updatedAt: fromEpoch(w.updatedAt),
  };
}

export const fileToWire = (f: CatalogueFile): CatalogueWireFile => ({ snapshotAt: f.snapshotAt, builtAt: f.builtAt, products: f.products.map(toWire) });
export const fileFromWire = (w: CatalogueWireFile): CatalogueFile => ({ snapshotAt: w.snapshotAt, builtAt: w.builtAt, products: w.products.map(fromWire) });

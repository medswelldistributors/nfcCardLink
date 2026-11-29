export type CategoryKey = "tablet" | "capsule" | "liquid" | "cream-gel" | "injection" | "powder-sachet" | "other";

export type Product = {
  id: string; // the Firestore document id (from doc.name), never the `id` field
  slug: string; // D3
  name: string;
  companyName: string; // "" when missing
  companySlug: string; // slugify(companyName.trim().toUpperCase()) — "" when the company name has no letters/digits
  content: string;
  form: string;
  mg: string;
  mrp: number | null;
  rate: number | null;
  unitOfSale: string;
  unitName: string;
  imageUrl: string | null;
  isPopular: boolean; // missing → false
  category: CategoryKey; // categoryOf(form), the 3.3 rules
  createdAt: string | null; // ISO, fixed 6-digit fraction (server time)
  updatedAt: string | null; // ISO, fixed 6-digit fraction (server time)
};

export type CatalogueFile = {
  /** Freshness baseline T: the newest server timestamp the build saw (products and meta/catalogue). */
  snapshotAt: string;
  /** The build machine's time, for display and logs only. */
  builtAt: string;
  /** Already in display order (3.3). */
  products: Product[];
};

export type Company = {
  slug: string;
  name: string;
  count: number;
};

"use client";
// A built product page, kept fresh: once the store has fresh data, a changed product shows its new name and
// prices, and a deleted one shows a banner with the order controls disabled (7.3).
import { useCatalogue } from "@/lib/catalogue/store";
import type { Product } from "@/lib/catalogue/types";
import { ProductDetail } from "./ProductDetail";

export function ProductPageClient({ product, related }: { product: Product; related: { company: Product[]; content: Product[] } }) {
  const store = useCatalogue();
  if (store.status !== "ready") return <ProductDetail product={product} related={related} />;
  const fresh = store.file.products.find((p) => p.id === product.id);
  if (!fresh) return <ProductDetail product={product} related={related} deleted />;
  return <ProductDetail product={fresh} related={related} />;
}

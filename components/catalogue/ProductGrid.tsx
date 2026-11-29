"use client";
// A plain grid of catalogue cards with the quick view (company pages).
import { useState } from "react";
import type { Product } from "@/lib/catalogue/types";
import { ProductCard } from "./ProductCard";
import { QuickView } from "./QuickView";

export function ProductGrid({ products }: { products: Product[] }) {
  const [quick, setQuick] = useState<Product | null>(null);
  return (
    <>
      <div className="row row-cols-1 row-cols-sm-2 row-cols-md-3 row-cols-xl-4 g-4" id="product-list">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} onQuickView={setQuick} />
        ))}
      </div>
      <QuickView product={quick} onClose={() => setQuick(null)} />
    </>
  );
}

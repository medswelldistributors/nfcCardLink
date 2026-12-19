"use client";
import Link from "next/link";
import { useDistributorRates } from "@/components/catalogue/DistributorRateProvider";
import { LockedRate } from "@/components/catalogue/LockedRate";
import { ProductImage } from "@/components/ui/ProductImage";
import type { Product } from "@/lib/catalogue/types";

/** A small card with a real link, for the related products under a product. */
export function RelatedCard({ product: p }: { product: Product }) {
  const { unlocked } = useDistributorRates();
  return (
    <div className="col">
      <article className={`card h-100 related-card${p.isPopular ? " popular-card" : ""}`}>
        <div className="related-image">
          <ProductImage src={p.imageUrl} alt={p.name} className="product-image" width={160} height={160} sizes="160px" />
        </div>
        <div className="card-body p-2">
          <h3 className="related-title">
            <Link href={`/products/${p.slug}`} prefetch={false}>
              {p.name}
            </Link>
          </h3>
          {p.rate ? unlocked ? <div className="related-rate">Rate {p.rate} ₹</div> : <LockedRate className="related-rate-lock" /> : null}
        </div>
      </article>
    </div>
  );
}

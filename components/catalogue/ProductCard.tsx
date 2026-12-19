"use client";
// One catalogue card. Same markup and classes as legacy/product.js renderProducts(), with a real link on the title.
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { ProductImage } from "@/components/ui/ProductImage";
import type { Product } from "@/lib/catalogue/types";
import { useDistributorRates } from "./DistributorRateProvider";
import { LockedRate } from "./LockedRate";
import { QuantitySelector, useOrderControl } from "./OrderControl";

type Props = {
  product: Product;
  preload?: boolean;
  /** fetchpriority="high": only the page's LCP candidate. */
  highPriority?: boolean;
  onQuickView: (p: Product) => void;
  /** Called before following the title link (the catalogue stores its scroll position). */
  onOpen?: (p: Product) => void;
};

export function ProductCard({ product: p, preload = false, highPriority = false, onQuickView, onOpen }: Props) {
  const ctl = useOrderControl(p);
  const { unlocked } = useDistributorRates();
  return (
    <div className="col product-col" data-product-id={p.id}>
      <article className={`card product-card h-100${p.isPopular ? " popular-card" : ""}`}>
        <div
          className="product-image-container"
          onClick={(e) => {
            // The checkbox and its tap zone only select the product; the rest of the image opens the quick view.
            if (!(e.target as HTMLElement).closest(".product-checkbox-hit")) onQuickView(p);
          }}
        >
          {p.isPopular ? (
            <span className="popular-badge">
              <Icon name="star" /> Popular
            </span>
          ) : null}
          <button type="button" className="quick-view-btn" aria-label={`Quick view: ${p.name}`}>
            <ProductImage src={p.imageUrl} alt={p.name} className="card-img-top product-image" preload={preload} fetchPriority={highPriority ? "high" : undefined} />
          </button>
          <label className="product-checkbox-hit">
            <input className="form-check-input product-checkbox" type="checkbox" aria-label={`Select ${p.name}`} checked={ctl.checked} onChange={(e) => ctl.toggle(e.target.checked)} />
          </label>
        </div>
        <div className="card-body">
          <div>
            <h2 className="card-title">
              <Link href={`/products/${p.slug}`} prefetch={false} onClick={() => onOpen?.(p)}>
                {p.name}
              </Link>
            </h2>
            <span className="product-content">
              {p.content} {p.form ? `(${p.mg})` : ""}
            </span>
            {p.companyName.trim() ? <div className="product-company">{p.companyName.trim()}</div> : null}
            <div className="packing-info-container mt-2"></div>
          </div>
          <div className="mt-3">
            <div className="d-flex justify-content-between align-items-center gap-2">
              <div>
                {p.mrp ? (
                  <>
                    <span className="card-price-amount">MRP {p.mrp} ₹</span>
                    {unlocked && p.rate ? <br /> : null}
                  </>
                ) : null}
                {unlocked && p.rate ? <span className="card-price">Rate {p.rate} ₹</span> : null}
              </div>
              <QuantitySelector name={p.name} ctl={ctl} />
            </div>
            {!unlocked && p.rate ? <LockedRate className="card-rate-lock" /> : null}
          </div>
        </div>
      </article>
    </div>
  );
}

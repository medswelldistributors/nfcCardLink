"use client";
// The product page body. No server-only imports: the fallback page renders it from fresh data in the browser.
import Link from "next/link";
import { useState } from "react";
import { useDistributorRates } from "@/components/catalogue/DistributorRateProvider";
import { LockedRate } from "@/components/catalogue/LockedRate";
import { QuantitySelector, useOrderControl } from "@/components/catalogue/OrderControl";
import { Dialog } from "@/components/ui/Dialog";
import { Icon } from "@/components/ui/Icon";
import { ProductImage } from "@/components/ui/ProductImage";
import { buildOrderMessage, unitOptions, whatsappUrl } from "@/lib/cart";
import { CATEGORY_LABELS } from "@/lib/catalogue/categories";
import type { Product } from "@/lib/catalogue/types";
import { absoluteUrl } from "@/lib/site";
import { RelatedCard } from "./RelatedCard";

type Props = {
  product: Product;
  related: { company: Product[]; content: Product[] };
  /** Fresh data says the product was deleted after the build. */
  deleted?: boolean;
};

export function ProductDetail({ product: p, related, deleted = false }: Props) {
  const ctl = useOrderControl(p);
  const { unlocked } = useDistributorRates();
  const [zoom, setZoom] = useState(false);
  const units = unitOptions(p.unitOfSale);
  const categoryHref = `/catlogue/${p.category}`;
  const orderUrl = whatsappUrl(buildOrderMessage([{ name: p.name, quantity: 1, unit: units[0] ?? "" }]));

  const share = async () => {
    const url = absoluteUrl(`/products/${p.slug}`);
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: p.name, text: p.name, url });
      } catch {
        /* cancelled */
      }
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(`${p.name} ${url}`)}`, "_blank", "noopener");
    }
  };

  return (
    <>
      <nav aria-label="Breadcrumb">
        <ol className="breadcrumb product-breadcrumb">
          <li className="breadcrumb-item">
            <Link href="/">Home</Link>
          </li>
          <li className="breadcrumb-item">
            <Link href="/catlogue" prefetch={false}>
              Catalogue
            </Link>
          </li>
          <li className="breadcrumb-item">
            <Link href={categoryHref} prefetch={false}>
              {CATEGORY_LABELS[p.category]}
            </Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">
            {p.name}
          </li>
        </ol>
      </nav>

      {deleted ? (
        <div className="alert alert-danger d-flex align-items-center gap-2" role="alert" id="product-deleted-banner">
          <Icon name="triangle-exclamation" />
          <span>This product is no longer in the catalogue</span>
        </div>
      ) : null}

      <div className="row g-4 align-items-start">
        <div className="col-md-5">
          <div className={`product-hero${p.isPopular ? " popular-card" : ""}`}>
            <button type="button" className="product-hero-btn" aria-label={`Larger image of ${p.name}`} onClick={() => setZoom(true)}>
              <ProductImage src={p.imageUrl} alt={p.name} className="product-hero-image" sizes="(max-width: 768px) 100vw, 480px" width={480} height={480} preload fetchPriority="high" />
            </button>
          </div>
        </div>

        <div className="col-md-7">
          <h1 className="product-title">
            {p.name}
            {p.isPopular ? (
              <span className="popular-badge-inline ms-2">
                <Icon name="star" /> Popular
              </span>
            ) : null}
          </h1>

          <table className="table table-sm product-facts mt-3">
            <tbody>
              {p.content ? (
                <tr>
                  <th scope="row">Content</th>
                  <td>{p.content}</td>
                </tr>
              ) : null}
              {p.form ? (
                <tr>
                  <th scope="row">Form</th>
                  <td>{p.form}</td>
                </tr>
              ) : null}
              {p.mg ? (
                <tr>
                  <th scope="row">Strength/Vol</th>
                  <td>{p.mg}</td>
                </tr>
              ) : null}
              {p.companyName ? (
                <tr>
                  <th scope="row">Company</th>
                  <td>{p.companySlug ? <Link href={`/companies/${p.companySlug}`} prefetch={false}>{p.companyName}</Link> : p.companyName}</td>
                </tr>
              ) : null}
              {p.unitName ? (
                <tr>
                  <th scope="row">Unit</th>
                  <td>{p.unitName}</td>
                </tr>
              ) : null}
              {units.some(Boolean) ? (
                <tr>
                  <th scope="row">Sold as</th>
                  <td>{units.filter(Boolean).join(" / ")}</td>
                </tr>
              ) : null}
            </tbody>
          </table>

          <div className="product-prices">
            {p.mrp ? (
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted fs-5">MRP:</span>
                <span className="fs-5 text-decoration-line-through">&#8377; {p.mrp}</span>
              </div>
            ) : null}
            {p.rate ? (
              <div className="d-flex justify-content-between align-items-center">
                <span className="text-muted fs-5">Your Rate:</span>
                {unlocked ? <span className="h3 fw-bold text-primary mb-0">&#8377; {p.rate}</span> : <LockedRate />}
              </div>
            ) : null}
            <p className="small mt-2 mb-0 product-price-note">
              <Icon name="circle-info" className="text-warning me-1" />
              Note: Prices may vary by up to <strong>±5%</strong> depending on the order quantity.
            </p>
          </div>

          <div className="product-order mt-3 d-flex flex-wrap align-items-center gap-3">
            <div className="form-check mb-0">
              <input className="form-check-input" type="checkbox" id="add-to-order" checked={ctl.checked} disabled={deleted} onChange={(e) => ctl.toggle(e.target.checked)} />
              <label className="form-check-label fw-semibold" htmlFor="add-to-order">
                Add to order
              </label>
            </div>
            <QuantitySelector name={p.name} ctl={ctl} disabled={deleted} />
          </div>

          <div className="d-flex flex-wrap gap-2 mt-3">
            {deleted ? (
              <button type="button" className="btn btn-success" disabled>
                <Icon name="whatsapp" className="me-2" />
                Order this on WhatsApp
              </button>
            ) : (
              <a className="btn btn-success" href={orderUrl} target="_blank" rel="noopener noreferrer">
                <Icon name="whatsapp" className="me-2" />
                Order this on WhatsApp
              </a>
            )}
            <button type="button" className="btn btn-outline-secondary" onClick={share}>
              <Icon name="share-nodes" className="me-2" />
              Share
            </button>
          </div>
        </div>
      </div>

      {related.company.length ? (
        <section className="mt-5" aria-labelledby="related-company">
          <h2 className="related-heading" id="related-company">
            More from {p.companyName.trim()}
          </h2>
          <div className="row row-cols-2 row-cols-sm-3 row-cols-lg-4 g-3">
            {related.company.map((r) => (
              <RelatedCard key={r.id} product={r} />
            ))}
          </div>
        </section>
      ) : null}
      {related.content.length ? (
        <section className="mt-5" aria-labelledby="related-content">
          <h2 className="related-heading" id="related-content">
            Same content: {p.content.trim()}
          </h2>
          <div className="row row-cols-2 row-cols-sm-3 row-cols-lg-4 g-3">
            {related.content.map((r) => (
              <RelatedCard key={r.id} product={r} />
            ))}
          </div>
        </section>
      ) : null}

      <p className="mt-5 mb-0">
        <Link href={categoryHref} prefetch={false} className="back-link">
          <Icon name="arrow-left" className="me-2" />
          Back to catalogue
        </Link>
      </p>

      <Dialog open={zoom} onClose={() => setZoom(false)} labelledBy="zoom-title" dialogClassName="modal-dialog-centered modal-lg">
        <div className="modal-header">
          <h5 className="modal-title" id="zoom-title">
            {p.name}
          </h5>
          <button type="button" className="btn-close" aria-label="Close" onClick={() => setZoom(false)}></button>
        </div>
        <div className="modal-body p-4 text-center">
          <ProductImage src={p.imageUrl} alt={p.name} className="img-fluid" sizes="(max-width: 992px) 100vw, 800px" width={800} height={800} style={{ maxHeight: "75vh", objectFit: "contain", width: "auto" }} />
        </div>
      </Dialog>
    </>
  );
}

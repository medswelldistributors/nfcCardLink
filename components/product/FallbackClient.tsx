"use client";
// nginx serves this shell (with a 404 status) for /products/<slug> pages that the last build did not make.
// It finds the product in fresh data and shows it, or says it was not found.
import Link from "next/link";
import { useEffect, useState } from "react";
import { relatedProducts } from "@/lib/catalogue/related";
import { useCatalogue } from "@/lib/catalogue/store";
import { fitTitle, fullTitle, productTitle } from "@/lib/seo";
import { ProductDetail } from "./ProductDetail";

export function FallbackClient() {
  const store = useCatalogue({ eager: true });
  const [slug, setSlug] = useState<string | null>(null);

  useEffect(() => {
    const m = /^\/products\/([^/?#]+)/.exec(window.location.pathname);
    let s = "";
    try {
      s = m ? decodeURIComponent(m[1]) : "";
    } catch {
      s = m ? m[1] : "";
    }
    setSlug(s);
  }, []);

  const product = store.status === "ready" && slug ? store.file.products.find((p) => p.slug === slug) : undefined;

  useEffect(() => {
    if (product) document.title = fullTitle(fitTitle(productTitle(product)));
    else if (slug !== null && store.status !== "idle" && store.status !== "loading") document.title = "Product not found | MedsWell Distributors";
  }, [product, slug, store.status]);

  if (slug === null || store.status === "idle" || store.status === "loading") {
    return (
      <div className="text-center py-5" role="status">
        <div className="spinner-border text-primary" style={{ width: "3rem", height: "3rem" }}>
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="text-muted mt-3">Loading product...</p>
      </div>
    );
  }

  if (product && store.status === "ready") {
    return <ProductDetail product={product} related={relatedProducts(store.file.products, product)} />;
  }

  const words = slug.replace(/-[a-z0-9]{6}$/, "").replace(/-+/g, " ").trim();
  return (
    <div className="text-center py-5">
      <h1 className="display-6 fw-bold text-primary mb-3">Product not found</h1>
      <p className="text-muted">This product is not in the catalogue.</p>
      <p className="mb-2">
        <Link href={`/catlogue?q=${encodeURIComponent(words)}`} prefetch={false} id="fallback-search-link">
          Search the catalogue for “{words}”
        </Link>
      </p>
      <p>
        <Link href="/catlogue" prefetch={false}>
          Go to the catalogue
        </Link>
      </p>
    </div>
  );
}

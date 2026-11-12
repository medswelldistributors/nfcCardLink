"use client";
// The client part of a listing page. It takes over the server's 24 cards (same keys, same order: React keeps them),
// then loads /data/catalogue.json for infinite scroll and whole-list search.
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { filter } from "@/lib/catalogue/search";
import { loadCatalogue, useCatalogue } from "@/lib/catalogue/store";
import type { CategoryKey, Product } from "@/lib/catalogue/types";
import { PAGE_SIZE } from "@/lib/site";
import { useCatalogueQuery } from "./CatalogueProvider";
import { ProductCard } from "./ProductCard";
import { QuickView } from "./QuickView";

type Props = {
  /** This page's cards, as the server rendered them. */
  initial: Product[];
  /** Products in this listing (the build's count, until the data file arrives). */
  total: number;
  category: CategoryKey | null;
  /** Index of this page's first product in the listing. */
  offset: number;
  /** Preload the first 4 images (page 1 only). */
  preloadFirst: boolean;
};

// ---- position restore after Back (5.2 step 9) ----
const POS_KEY = "catalogue-pos";
const POS_MAX_AGE = 30 * 60 * 1000;
type Pos = { url: string; count: number; scrollY: number; at: number; anchorId?: string; anchorTop?: number };
const here = () => window.location.pathname + window.location.search;
const cardEl = (id: string) => document.querySelector(`[data-product-id="${CSS.escape(id)}"]`);

function readPos(): Pos | null {
  try {
    const pos = JSON.parse(sessionStorage.getItem(POS_KEY) ?? "null") as Pos | null;
    if (pos && pos.url === here() && Date.now() - pos.at < POS_MAX_AGE) return pos;
  } catch {}
  return null;
}

export function CatalogueGrid({ initial, total, category, offset, preloadFirst }: Props) {
  const { query, queryReady } = useCatalogueQuery();
  const deferredQuery = useDeferredValue(query);
  const searching = deferredQuery.trim() !== "";
  const store = useCatalogue();
  const [quick, setQuick] = useState<Product | null>(null);

  // How many cards to show, per query: a new query starts again at one chunk.
  const [chunk, setChunk] = useState({ q: "", n: PAGE_SIZE });
  const count = chunk.q === deferredQuery ? chunk.n : PAGE_SIZE;

  const full = useMemo(() => {
    if (store.status !== "ready") return null;
    return category ? store.file.products.filter((p) => p.category === category) : store.file.products;
  }, [store, category]);
  const matches = useMemo(() => (searching ? filter(full ?? initial, { query: deferredQuery }) : null), [searching, full, initial, deferredQuery]);

  let shown: Product[];
  let listTotal: number;
  let start = 0;
  if (matches) {
    shown = matches.slice(0, count);
    listTotal = matches.length;
  } else if (full) {
    shown = full.slice(offset, offset + count);
    listTotal = full.length;
    start = offset;
  } else {
    shown = initial;
    listTotal = total;
    start = offset;
  }
  const ready = !!full;
  const hasMore = matches ? ready && count < matches.length : start + shown.length < listTotal;
  const loadMore = () => {
    loadCatalogue().catch(() => {});
    setChunk({ q: deferredQuery, n: count + PAGE_SIZE });
  };

  // Searching needs the whole list now (the idle load may not have run yet).
  useEffect(() => {
    if (searching) loadCatalogue().catch(() => {});
  }, [searching]);

  // ---- infinite scroll ----
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        if (ready) setChunk({ q: deferredQuery, n: count + PAGE_SIZE });
        else loadCatalogue().catch(() => {}); // the effect runs again once the data is in
      },
      { rootMargin: "800px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ready, hasMore, count, deferredQuery]);

  // ---- position restore after Back ----
  const pending = useRef<Pos | null | undefined>(undefined);
  const [scrollTarget, setScrollTarget] = useState<Pos | null>(null);
  useEffect(() => {
    pending.current = readPos();
    if (pending.current) loadCatalogue().catch(() => {});
  }, []);
  useEffect(() => {
    const pos = pending.current;
    if (!pos || !queryReady || !ready || deferredQuery !== query) return;
    pending.current = null;
    setChunk({ q: deferredQuery, n: Math.max(PAGE_SIZE, pos.count) });
    setScrollTarget(pos);
  }, [queryReady, ready, deferredQuery, query]);
  useEffect(() => {
    if (!scrollTarget) return;
    const pos = scrollTarget;
    const raf = requestAnimationFrame(() => {
      const el = pos.anchorId ? cardEl(pos.anchorId) : null;
      if (el && typeof pos.anchorTop === "number") window.scrollBy(0, el.getBoundingClientRect().top - pos.anchorTop);
      else window.scrollTo(0, pos.scrollY);
      try {
        sessionStorage.removeItem(POS_KEY);
      } catch {}
      setScrollTarget(null);
    });
    return () => cancelAnimationFrame(raf);
  }, [scrollTarget]);

  const savePos = (p: Product) => {
    try {
      const pos: Pos = { url: here(), count, scrollY: window.scrollY, at: Date.now(), anchorId: p.id, anchorTop: cardEl(p.id)?.getBoundingClientRect().top };
      sessionStorage.setItem(POS_KEY, JSON.stringify(pos));
    } catch {}
  };

  const live = matches
    ? `Showing ${shown.length} of ${listTotal} products`
    : start > 0
      ? `Showing ${start + 1}–${start + shown.length} of ${listTotal} products`
      : `Showing ${shown.length} of ${listTotal} products`;

  return (
    <>
      <p className="visually-hidden" aria-live="polite">
        {live}
      </p>
      <div className="row row-cols-1 row-cols-sm-2 row-cols-md-3 row-cols-xl-4 g-4" id="product-list">
        {shown.map((p, i) => (
          <ProductCard
            key={p.id}
            product={p}
            preload={preloadFirst && !matches && i < 4}
            highPriority={preloadFirst && !matches && i === 0}
            onQuickView={setQuick}
            onOpen={savePos}
          />
        ))}
      </div>

      {shown.length === 0 && (ready || !searching) ? (
        <div className="empty-state" id="empty-state" style={{ display: "block" }}>
          <Icon name="box-open" className="d-block mx-auto" />
          <p className="fw-semibold mb-1">No products found</p>
          <p className="small">Try a different category or search term.</p>
        </div>
      ) : null}

      {store.status === "error" ? (
        <div className="text-center py-5">
          <Icon name="triangle-exclamation" className="text-danger fs-1 mb-3" />
          <p className="text-muted">Failed to load products. Please refresh the page.</p>
          <button className="btn btn-primary btn-sm" onClick={() => window.location.reload()}>
            <Icon name="rotate-right" className="me-2" />
            Retry
          </button>
        </div>
      ) : hasMore ? (
        <div className="text-center my-4">
          <div ref={sentinel} aria-hidden="true" />
          <button type="button" className="btn btn-outline-primary rounded-pill px-4" onClick={loadMore}>
            Load more
          </button>
        </div>
      ) : null}

      <QuickView product={quick} onClose={() => setQuick(null)} />
    </>
  );
}

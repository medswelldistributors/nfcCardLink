"use client";
// The client part of a listing page. It takes over the server's 24 cards (same keys, same order: React keeps them),
// then loads /data/catalogue.json for infinite scroll, whole-list search and sorting.
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { searchIndexFor, searchProducts } from "@/lib/catalogue/search";
import { sortProducts } from "@/lib/catalogue/sort";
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
  const { query, sort, queryReady } = useCatalogueQuery();
  const deferredQuery = useDeferredValue(query);
  const searchKey = deferredQuery.trim(); // "pan " and "pan" are the same search: no work, no reset
  const searching = searchKey !== "";
  const sorting = sort !== "";
  const store = useCatalogue();
  const [quick, setQuick] = useState<Product | null>(null);

  // How many cards to show, per query and sort: a new query or sort starts again at one chunk.
  const viewKey = `${sort}|${searchKey}`;
  const [chunk, setChunk] = useState({ k: viewKey, n: PAGE_SIZE });
  const count = chunk.k === viewKey ? chunk.n : PAGE_SIZE;

  const full = useMemo(() => {
    if (store.status !== "ready") return null;
    return category ? store.file.products.filter((p) => p.category === category) : store.file.products;
  }, [store, category]);
  // Ranked search over this listing (the category's list once loaded, this page's cards until then).
  // The index is built once per list; each keystroke only scans it.
  const searchList = full ?? initial;
  const results = useMemo(() => (searching ? searchProducts(searchIndexFor(searchList), searchKey) : null), [searching, searchList, searchKey]);
  // The client's own list (search and/or sort, from the top); null = this build page's slice of the display order.
  // A search keeps its close matches before its typo matches, also when sorted. A sort alone waits for the whole
  // list: sorting just this page's 24 cards would reorder them twice.
  const matches = useMemo(() => {
    if (results) return [...sortProducts(results.strict, sort), ...sortProducts(results.typo, sort)];
    return sorting && full ? sortProducts(full, sort) : null;
  }, [results, sorting, full, sort]);
  // Only typo matches: show them under "Did you mean…".
  const didYouMean = !!results && results.strict.length === 0 && results.typo.length > 0;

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
    setChunk({ k: viewKey, n: count + PAGE_SIZE });
  };

  // Searching and sorting need the whole list now (the idle load may not have run yet).
  useEffect(() => {
    if (searching || sorting) loadCatalogue().catch(() => {});
  }, [searching, sorting]);

  // ---- infinite scroll ----
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        if (ready) setChunk({ k: viewKey, n: count + PAGE_SIZE });
        else loadCatalogue().catch(() => {}); // the effect runs again once the data is in
      },
      { rootMargin: "800px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ready, hasMore, count, viewKey]);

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
    setChunk({ k: viewKey, n: Math.max(PAGE_SIZE, pos.count) });
    setScrollTarget(pos);
  }, [queryReady, ready, deferredQuery, query, viewKey]);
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

  const live = didYouMean
    ? `No exact matches. Showing ${shown.length} of ${listTotal} close matches`
    : matches
      ? `Showing ${shown.length} of ${listTotal} products`
      : start > 0
        ? `Showing ${start + 1}–${start + shown.length} of ${listTotal} products`
        : `Showing ${shown.length} of ${listTotal} products`;

  return (
    <>
      <p className="visually-hidden" aria-live="polite">
        {live}
      </p>
      {didYouMean ? <h2 className="h5 fw-semibold text-muted mb-3">Did you mean…</h2> : null}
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
          <p className="small">{searching ? "Check spelling or try fewer letters." : "Try a different category or search term."}</p>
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

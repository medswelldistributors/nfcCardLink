// Server component behind every listing route: /catlogue, /catlogue/page/[n], /catlogue/[category], /catlogue/[category]/page/[n].
import type { Metadata } from "next";
import { OrderBar } from "@/components/cart/OrderBar";
import { CatalogueFooter } from "@/components/layout/SiteFooter";
import { all, byCategory, pageCount, pageOf } from "@/lib/catalogue/build-data";
import { CATEGORY_LABELS } from "@/lib/catalogue/categories";
import type { CategoryKey } from "@/lib/catalogue/types";
import { clip, pageMeta } from "@/lib/seo";
import { PAGE_SIZE } from "@/lib/site";
import { CatalogueGrid } from "./CatalogueGrid";
import { CatalogueProvider, HideWhileFiltered } from "./CatalogueProvider";
import { CategoryPills } from "./CategoryPills";
import { Pagination } from "./Pagination";
import { PdfButton } from "./PdfButton";
import { PriceNote } from "./PriceNote";
import { SearchBox } from "./SearchBox";
import { SortSelect } from "./SortSelect";
import { UnlockDistributorRates } from "./UnlockDistributorRates";
import "@/styles/catalogue.css";

type Args = { category: CategoryKey | null; page: number };

const listOf = (category: CategoryKey | null) => (category ? byCategory(category) : all());
const baseOf = (category: CategoryKey | null) => (category ? `/catlogue/${category}` : "/catlogue");

/** Page numbers 2…last for a listing (for generateStaticParams). */
export const extraPages = (category: CategoryKey | null) => Array.from({ length: pageCount(listOf(category)) - 1 }, (_, i) => String(i + 2));

export function catalogueMetadata({ category, page }: Args): Metadata {
  const list = listOf(category);
  const pages = pageCount(list);
  const label = category ? CATEGORY_LABELS[category] : null;
  const path = page > 1 ? `${baseOf(category)}/page/${page}` : baseOf(category);
  const pageNote = page > 1 ? ` Page ${page} of ${pages}.` : "";
  const title = `${label ? `${label} – Product Catalog` : "Medicine & Medical Supply Catalog"}${page > 1 ? ` – Page ${page}` : ""}`;
  const description = clip(
    label
      ? `${list.length} ${label.toLowerCase()} products at MedsWell Distributors, Surkhai (Navsari), with MRP and rates.${pageNote} Order on WhatsApp.`
      : `Browse ${list.length} medicines and medical supplies at MedsWell Distributors, Surkhai (Navsari): tablets, syrups, injections and more.${pageNote} Order on WhatsApp.`,
  );
  return pageMeta({ title, description, path, noindex: list.length === 0 });
}

export function CataloguePage({ category, page }: Args) {
  const list = listOf(category);
  const pages = pageCount(list);
  const items = pageOf(list, page);
  const label = category ? CATEGORY_LABELS[category] : null;
  const h1 = `${label ? `${label} — ` : ""}MedsWell Product Catalog${page > 1 ? ` — Page ${page}` : ""}`;

  return (
    <div className="page-catalogue">
      <CatalogueProvider key={`${category ?? "all"}-${page}`}>
        <header className="catalog-header">
          <div className="container text-center">
            <h1 className="display-5 fw-bold text-primary mb-2">{h1}</h1>
            <p className="lead text-muted mb-4">Your trusted partner in quality medical supplies.</p>
            <SearchBox />
            <div className="action-area">
              <PdfButton />
              <UnlockDistributorRates />
            </div>
          </div>
        </header>

        <div className="filter-section">
          <CategoryPills active={category ?? "all"} />
          <SortSelect />
        </div>
        <PriceNote />

        <main className="container">
          <CatalogueGrid initial={items} total={list.length} category={category} offset={(page - 1) * PAGE_SIZE} preloadFirst={page === 1} />
          <HideWhileFiltered>
            <Pagination base={baseOf(category)} page={page} pages={pages} />
          </HideWhileFiltered>
        </main>

        <CatalogueFooter />
        <OrderBar />
      </CatalogueProvider>
    </div>
  );
}

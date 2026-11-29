import type { Metadata } from "next";
import Link from "next/link";
import { CatalogueFooter } from "@/components/layout/SiteFooter";
import { Icon } from "@/components/ui/Icon";
import "@/styles/catalogue.css";

// Next adds <meta name="robots" content="noindex"> to the not-found page by itself.
export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <div className="page-catalogue">
      <main className="container text-center py-5">
        <h1 className="display-6 fw-bold text-primary mb-3">Page not found</h1>
        <p className="text-muted">The page you asked for is not here. Search the catalogue instead:</p>
        <form action="/catlogue" method="get" role="search" className="search-wrapper my-4">
          <div className="search-icon-box">
            <Icon name="magnifying-glass" />
          </div>
          <input type="search" name="q" id="search-input" className="form-control" placeholder="Search medicine, brand, or category..." aria-label="Search the catalogue" />
        </form>
        <p>
          <Link href="/">Home</Link>
          <span className="mx-2 text-muted" aria-hidden="true">
            ·
          </span>
          <Link href="/catlogue" prefetch={false}>
            Catalogue
          </Link>
        </p>
      </main>
      <CatalogueFooter />
    </div>
  );
}

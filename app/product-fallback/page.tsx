import type { Metadata } from "next";
import { OrderBar } from "@/components/cart/OrderBar";
import { CatalogueFooter } from "@/components/layout/SiteFooter";
import { FallbackClient } from "@/components/product/FallbackClient";
import "@/styles/catalogue.css";

export const metadata: Metadata = {
  title: "Product",
  robots: { index: false, follow: true },
};

export default function ProductFallbackPage() {
  return (
    <div className="page-catalogue page-product" data-fallback-shell="">
      <main className="container py-4">
        <FallbackClient />
      </main>
      <CatalogueFooter />
      <OrderBar />
    </div>
  );
}

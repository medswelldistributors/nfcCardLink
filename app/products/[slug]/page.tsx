import { notFound } from "next/navigation";
import { OrderBar } from "@/components/cart/OrderBar";
import { CatalogueFooter } from "@/components/layout/SiteFooter";
import { ProductPageClient } from "@/components/product/ProductPageClient";
import { JsonLd } from "@/components/ui/JsonLd";
import { all, bySlug, productTitleFor } from "@/lib/catalogue/build-data";
import { CATEGORY_LABELS } from "@/lib/catalogue/categories";
import { relatedProducts } from "@/lib/catalogue/related";
import { ogImage } from "@/lib/cloudinary";
import { breadcrumbJsonLd, pageMeta, productDescription, productJsonLd } from "@/lib/seo";
import "@/styles/catalogue.css";

type Params = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => all().map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: Params) {
  const p = bySlug((await params).slug);
  if (!p) return {};
  return pageMeta({
    ...productTitleFor(p),
    description: productDescription(p),
    path: `/products/${p.slug}`,
    image: ogImage(p.imageUrl),
    imageAlt: p.name,
  });
}

export default async function ProductPage({ params }: Params) {
  const p = bySlug((await params).slug);
  if (!p) notFound();
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Catalogue", path: "/catlogue" },
    { name: CATEGORY_LABELS[p.category], path: `/catlogue/${p.category}` },
    { name: p.name, path: `/products/${p.slug}` },
  ];
  return (
    <div className="page-catalogue page-product">
      <main className="container py-4">
        <ProductPageClient product={p} related={relatedProducts(all(), p)} />
      </main>
      <CatalogueFooter />
      <OrderBar />
      <JsonLd data={productJsonLd(p)} />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
    </div>
  );
}

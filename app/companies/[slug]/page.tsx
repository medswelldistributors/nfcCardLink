import { notFound } from "next/navigation";
import { OrderBar } from "@/components/cart/OrderBar";
import { PriceNote } from "@/components/catalogue/PriceNote";
import { ProductGrid } from "@/components/catalogue/ProductGrid";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { CatalogueFooter } from "@/components/layout/SiteFooter";
import { JsonLd } from "@/components/ui/JsonLd";
import { byCompany, companies, companyBySlug } from "@/lib/catalogue/build-data";
import { ogImage } from "@/lib/cloudinary";
import { breadcrumbJsonLd, clip, fitTitle, pageMeta } from "@/lib/seo";
import "@/styles/catalogue.css";

type Params = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => companies().map((c) => ({ slug: c.slug }));

export async function generateMetadata({ params }: Params) {
  const c = companyBySlug((await params).slug);
  if (!c) return {};
  const products = byCompany(c.slug);
  return pageMeta({
    ...fitTitle(`${c.name} Products`),
    description: clip(
      `${c.count} ${c.count === 1 ? "product" : "products"} by ${c.name} at MedsWell Distributors, Surkhai (Navsari), with MRP and rates. Order on WhatsApp: +91 99046 85222.`,
    ),
    path: `/companies/${c.slug}`,
    image: ogImage(products.find((p) => p.imageUrl)?.imageUrl ?? null),
    imageAlt: `${c.name} products`,
    noindex: c.count < 2, // D14: thin pages stay out of the index
  });
}

export default async function CompanyPage({ params }: Params) {
  const c = companyBySlug((await params).slug);
  if (!c) notFound();
  const products = byCompany(c.slug);
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Companies", path: "/companies" },
    { name: c.name, path: `/companies/${c.slug}` },
  ];
  return (
    <div className="page-catalogue page-company">
      <main className="container py-4">
        <Breadcrumbs crumbs={crumbs} />
        <h1 className="display-6 fw-bold text-primary mb-2">{c.name} products</h1>
        <p className="text-muted mb-0">
          {c.count} {c.count === 1 ? "product" : "products"} by {c.name} in the MedsWell catalogue.
        </p>
        <PriceNote />
        <ProductGrid products={products} />
      </main>
      <CatalogueFooter />
      <OrderBar />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
    </div>
  );
}

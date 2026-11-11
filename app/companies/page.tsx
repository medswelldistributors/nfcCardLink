import Link from "next/link";
import { OrderBar } from "@/components/cart/OrderBar";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { CatalogueFooter } from "@/components/layout/SiteFooter";
import { JsonLd } from "@/components/ui/JsonLd";
import { all, companies } from "@/lib/catalogue/build-data";
import { breadcrumbJsonLd, pageMeta } from "@/lib/seo";
import "@/styles/catalogue.css";

export const metadata = pageMeta({
  title: "Companies A–Z – Product Catalog",
  description: `The ${companies().length} companies in the MedsWell Distributors catalogue, A–Z, with the number of products from each. Surkhai (Navsari), Gujarat.`,
  path: "/companies",
});

const letterOf = (name: string) => {
  const c = name.trim().charAt(0).toUpperCase();
  return /[A-Z]/.test(c) ? c : "#";
};

export default function CompaniesPage() {
  const list = companies();
  const groups = new Map<string, typeof list>();
  for (const c of list) groups.set(letterOf(c.name), [...(groups.get(letterOf(c.name)) ?? []), c]);
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Companies", path: "/companies" },
  ];
  return (
    <div className="page-catalogue page-companies">
      <main className="container py-4">
        <Breadcrumbs crumbs={crumbs} />
        <h1 className="display-6 fw-bold text-primary mb-2">Companies</h1>
        <p className="text-muted mb-4">
          {list.length} companies, {all().length} products. Pick a company to see its products.
        </p>
        {[...groups.entries()].map(([letter, items]) => (
          <section key={letter} className="mb-4" aria-labelledby={`letter-${letter}`}>
            <h2 className="company-letter" id={`letter-${letter}`}>
              {letter}
            </h2>
            <ul className="company-list list-unstyled">
              {items.map((c) => (
                <li key={c.slug}>
                  <Link href={`/companies/${c.slug}`} prefetch={false}>
                    {c.name}
                  </Link>{" "}
                  <span className="text-muted small">({c.count})</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
      <CatalogueFooter />
      <OrderBar />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
    </div>
  );
}

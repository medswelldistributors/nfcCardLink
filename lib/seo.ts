// Metadata helpers and JSON-LD builders.
import type { Metadata } from "next";
import { CATEGORY_LABELS } from "./catalogue/categories";
import type { Product } from "./catalogue/types";
import { ogImage, resized } from "./cloudinary";
import { absoluteUrl, BUSINESS, SCHEMA_INCLUDE_PRICE } from "./site";

export const TITLE_SUFFIX = " | MedsWell Distributors";

type PageMetaInput = {
  /** Without the " | MedsWell Distributors" suffix, unless absolute is set. */
  title: string;
  absolute?: boolean;
  description: string;
  path: string;
  image?: string;
  imageAlt?: string;
  noindex?: boolean;
};

export function pageMeta({ title, absolute, description, path, image = ogImage(null), imageAlt = BUSINESS.name, noindex }: PageMetaInput): Metadata {
  const fullTitle = absolute ? title : `${title}${TITLE_SUFFIX}`;
  return {
    title: absolute ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName: BUSINESS.name,
      type: "website",
      locale: "en_IN",
      images: [{ url: image, width: 1200, height: 630, alt: imageAlt }],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [image] },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

/** Cuts at a word so the result is at most `max` characters. */
export function clip(text: string, max = 160) {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const at = cut.lastIndexOf(" ");
  return `${(at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,.;:–-]+$/, "")}…`;
}

// ---------- products (6.2) ----------

const hasText = (s: string) => /[a-z0-9]/i.test(s);

/** The brief's formula: "<name>[ <mg>] – <company>". A placeholder strength like "-" is left out. */
export function productTitle(p: Product) {
  const mg = p.mg && hasText(p.mg) && !p.name.toLowerCase().includes(p.mg.toLowerCase()) ? ` ${p.mg}` : "";
  const company = p.companyName.trim() ? ` – ${p.companyName.trim()}` : "";
  return `${p.name.trim()}${mg}${company}`.replace(/\s+/g, " ");
}

/**
 * 9.3 wants a 20–70 character <title>. Keep the " | MedsWell Distributors" suffix when it fits,
 * otherwise drop it, otherwise cut the title at a word.
 */
export function fitTitle(base: string): { title: string; absolute: boolean } {
  if ((base + TITLE_SUFFIX).length <= 70) return { title: base, absolute: false };
  if (base.length <= 70) return { title: base, absolute: true };
  return { title: clip(base, 70), absolute: true };
}

export const fullTitle = (t: { title: string; absolute: boolean }) => (t.absolute ? t.title : `${t.title}${TITLE_SUFFIX}`);

/** 6.2: "<name> (<content>) <form> by <company>.[ MRP ₹<mrp>.] Order from …", at most 160 characters. When it is too
 *  long, the first sentence is cut at a word, so the MRP and the closing sentence always stay whole. */
export function productDescription(p: Product) {
  const tail = " Order from MedsWell Distributors, Navsari, on WhatsApp.";
  const mrp = p.mrp ? ` MRP ₹${p.mrp}.` : "";
  const main = `${p.name} (${p.content}) ${p.form} by ${p.companyName}.`.replace(/\s+/g, " ").trim();
  const room = 160 - tail.length - mrp.length;
  return `${main.length > room ? clip(main, room) : main}${mrp}${tail}`;
}

// ---------- JSON-LD ----------

export const storeJsonLd = () => ({
  "@context": "https://schema.org",
  "@type": "WholesaleStore",
  name: BUSINESS.name,
  url: absoluteUrl("/"),
  image: BUSINESS.bannerImage,
  telephone: BUSINESS.phoneSchema,
  email: BUSINESS.email,
  address: { "@type": "PostalAddress", ...BUSINESS.address },
});

export const websiteJsonLd = () => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: BUSINESS.name,
  url: absoluteUrl("/"),
});

export type Crumb = { name: string; path: string };

export const breadcrumbJsonLd = (crumbs: Crumb[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: absoluteUrl(c.path) })),
});

export function productJsonLd(p: Product) {
  const url = absoluteUrl(`/products/${p.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    ...(p.imageUrl ? { image: [resized(p.imageUrl, 400), resized(p.imageUrl, 800)] } : {}),
    description: productDescription(p),
    sku: p.id,
    ...(p.companyName ? { brand: { "@type": "Brand", name: p.companyName } } : {}),
    category: CATEGORY_LABELS[p.category],
    ...(SCHEMA_INCLUDE_PRICE && p.rate != null
      ? { offers: { "@type": "Offer", price: p.rate, priceCurrency: "INR", url, seller: { "@type": "Organization", name: BUSINESS.name } } }
      : {}),
  };
}

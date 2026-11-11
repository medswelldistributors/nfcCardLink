import type { MetadataRoute } from "next";
import { all, byCategory, companies, pageCount } from "@/lib/catalogue/build-data";
import { CATEGORY_ORDER } from "@/lib/catalogue/categories";
import { absoluteUrl } from "@/lib/site";

export const dynamic = "force-static";

/** Indexable pages only: no admin, login, fallback, 404, empty categories or one-product companies (D14). */
export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];
  const add = (path: string, lastModified?: string | null) => entries.push({ url: absoluteUrl(path), ...(lastModified ? { lastModified } : {}) });
  const newest = (list: { createdAt: string | null; updatedAt: string | null }[]) =>
    list.reduce<string | null>((m, p) => {
      const t = p.updatedAt ?? p.createdAt;
      return t && (!m || t > m) ? t : m;
    }, null);

  add("/");
  add("/catlogue", newest(all()));
  for (let n = 2; n <= pageCount(all()); n++) add(`/catlogue/page/${n}`);
  for (const c of CATEGORY_ORDER) {
    const list = byCategory(c);
    if (list.length === 0) continue;
    add(`/catlogue/${c}`, newest(list));
    for (let n = 2; n <= pageCount(list); n++) add(`/catlogue/${c}/page/${n}`);
  }
  for (const p of all()) add(`/products/${p.slug}`, p.updatedAt ?? p.createdAt);
  add("/companies");
  for (const c of companies()) if (c.count >= 2) add(`/companies/${c.slug}`);
  return entries;
}

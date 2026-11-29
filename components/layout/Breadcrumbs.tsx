import Link from "next/link";
import type { Crumb } from "@/lib/seo";

/** Visible breadcrumbs. The last crumb is the current page. */
export function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="breadcrumb product-breadcrumb">
        {crumbs.map((c, i) =>
          i === crumbs.length - 1 ? (
            <li key={c.path} className="breadcrumb-item active" aria-current="page">
              {c.name}
            </li>
          ) : (
            <li key={c.path} className="breadcrumb-item">
              <Link href={c.path} prefetch={false}>
                {c.name}
              </Link>
            </li>
          ),
        )}
      </ol>
    </nav>
  );
}

"use client";
// The filter pills as real links. The active pill comes from the route; the current search and sort travel along.
import Link from "next/link";
import { CATEGORY_LABELS, CATEGORY_ORDER } from "@/lib/catalogue/categories";
import type { CategoryKey } from "@/lib/catalogue/types";
import { useCatalogueQuery } from "./CatalogueProvider";

export function CategoryPills({ active }: { active: CategoryKey | "all" }) {
  const { query, sort } = useCatalogueQuery();
  const params = new URLSearchParams();
  if (query.trim()) params.set("q", query);
  if (sort) params.set("sort", sort);
  const q = params.toString() ? `?${params}` : "";
  const pills: { key: CategoryKey | "all"; label: string; href: string }[] = [
    { key: "all", label: "All", href: "/catlogue" },
    ...CATEGORY_ORDER.map((key) => ({ key, label: CATEGORY_LABELS[key], href: `/catlogue/${key}` })),
  ];
  return (
    <nav className="filter-bar" id="filter-bar" aria-label="Categories">
      {pills.map((p) => (
        <Link
          key={p.key}
          href={`${p.href}${q}`}
          prefetch={false}
          className={`filter-pill${p.key === active ? " active" : ""}`}
          data-category={p.key}
          aria-current={p.key === active ? "page" : undefined}
        >
          {p.label}
        </Link>
      ))}
    </nav>
  );
}

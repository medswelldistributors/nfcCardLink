"use client";
import { SORT_OPTIONS, isSortKey } from "@/lib/catalogue/sort";
import { useCatalogueQuery } from "./CatalogueProvider";

/** "Sort by" for the listing: medicine name, composition or company. Default keeps the catalogue order. */
export function SortSelect() {
  const { sort, setSort } = useCatalogueQuery();
  return (
    <div className="sort-bar">
      <label htmlFor="sort-select" className="sort-label">
        Sort by
      </label>
      <select
        id="sort-select"
        className="form-select form-select-sm sort-select"
        value={sort}
        onChange={(e) => {
          if (isSortKey(e.target.value)) setSort(e.target.value);
        }}
      >
        {SORT_OPTIONS.map((o) => (
          <option key={o.key || "default"} value={o.key}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

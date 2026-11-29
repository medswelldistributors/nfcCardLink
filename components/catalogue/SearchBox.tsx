"use client";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useCatalogueQuery } from "./CatalogueProvider";

/** The header search box. Debounced by 150 ms. */
export function SearchBox() {
  const { query, setQuery } = useCatalogueQuery();
  const [value, setValue] = useState(query);
  const sent = useRef(query);

  // A value that arrives from outside (the initial ?q=) fills the box.
  useEffect(() => {
    if (query !== sent.current) {
      sent.current = query;
      setValue(query);
    }
  }, [query]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (value !== sent.current) {
        sent.current = value;
        setQuery(value);
      }
    }, 150);
    return () => clearTimeout(t);
  }, [value, setQuery]);

  return (
    <div className="search-wrapper">
      <div className="search-icon-box">
        <Icon name="magnifying-glass" />
      </div>
      <input
        type="text"
        id="search-input"
        className="form-control"
        placeholder="Search medicine, brand, or category..."
        aria-label="Search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
    </div>
  );
}

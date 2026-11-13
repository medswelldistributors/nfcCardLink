"use client";
// The search query and the sort order shared by the search box, the sort select, the pills and the grid.
// Synced to ?q= and ?sort= with history.replaceState.
// useSearchParams lives in its own <Suspense> so the static HTML keeps the server cards (not a fallback).
import { createContext, Suspense, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { isSortKey, type SortKey } from "@/lib/catalogue/sort";

type QueryApi = { query: string; setQuery: (q: string) => void; sort: SortKey; setSort: (s: SortKey) => void; queryReady: boolean };
const QueryContext = createContext<QueryApi>({ query: "", setQuery: () => {}, sort: "", setSort: () => {}, queryReady: false });

function QuerySync({ onInit }: { onInit: (q: string, sort: SortKey) => void }) {
  const params = useSearchParams();
  useEffect(() => {
    const sort = params.get("sort") ?? "";
    onInit(params.get("q") ?? "", isSortKey(sort) ? sort : "");
    // only the first value: later changes come from setQuery / setSort themselves
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

/** Sets (or, when empty, removes) one search param without a navigation. */
function writeParam(name: string, value: string) {
  try {
    const url = new URL(window.location.href);
    if (value.trim()) url.searchParams.set(name, value);
    else url.searchParams.delete(name);
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  } catch {}
}

export function CatalogueProvider({ children }: { children: React.ReactNode }) {
  const [query, setQueryState] = useState("");
  const [sort, setSortState] = useState<SortKey>("");
  const [queryReady, setQueryReady] = useState(false);

  const setQuery = useCallback((q: string) => {
    setQueryState(q);
    writeParam("q", q);
  }, []);

  const setSort = useCallback((s: SortKey) => {
    setSortState(s);
    writeParam("sort", s);
  }, []);

  const onInit = useCallback((q: string, s: SortKey) => {
    setQueryState(q);
    setSortState(s);
    setQueryReady(true);
  }, []);

  const api = useMemo(() => ({ query, setQuery, sort, setSort, queryReady }), [query, setQuery, sort, setSort, queryReady]);
  return (
    <QueryContext.Provider value={api}>
      <Suspense fallback={null}>
        <QuerySync onInit={onInit} />
      </Suspense>
      {children}
    </QueryContext.Provider>
  );
}

export const useCatalogueQuery = () => useContext(QueryContext);

/** Hides server-rendered content (the page links) while a search or a sort is active: the grid then shows the
 *  client's own list from the top, which the build's pages don't match. */
export function HideWhileFiltered({ children }: { children: React.ReactNode }) {
  const { query, sort } = useCatalogueQuery();
  return <div hidden={query.trim() !== "" || sort !== ""}>{children}</div>;
}

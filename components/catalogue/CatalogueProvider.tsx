"use client";
// The search query shared by the search box, the pills and the grid. Synced to ?q= with history.replaceState.
// useSearchParams lives in its own <Suspense> so the static HTML keeps the server cards (not a fallback).
import { createContext, Suspense, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

type QueryApi = { query: string; setQuery: (q: string) => void; queryReady: boolean };
const QueryContext = createContext<QueryApi>({ query: "", setQuery: () => {}, queryReady: false });

function QuerySync({ onInit }: { onInit: (q: string) => void }) {
  const params = useSearchParams();
  useEffect(() => {
    onInit(params.get("q") ?? "");
    // only the first value: later changes come from setQuery itself
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

export function CatalogueProvider({ children }: { children: React.ReactNode }) {
  const [query, setQueryState] = useState("");
  const [queryReady, setQueryReady] = useState(false);

  const setQuery = useCallback((q: string) => {
    setQueryState(q);
    try {
      const url = new URL(window.location.href);
      if (q.trim()) url.searchParams.set("q", q);
      else url.searchParams.delete("q");
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    } catch {}
  }, []);

  const onInit = useCallback((q: string) => {
    setQueryState(q);
    setQueryReady(true);
  }, []);

  const api = useMemo(() => ({ query, setQuery, queryReady }), [query, setQuery, queryReady]);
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

/** Hides server-rendered content (the page links) while a search is active. */
export function HideWhileSearching({ children }: { children: React.ReactNode }) {
  const { query } = useCatalogueQuery();
  return <div hidden={query.trim() !== ""}>{children}</div>;
}

// The browser's catalogue store: /data/catalogue.json + freshness, loaded at most once per page view and shared by
// the catalogue, product, fallback and PDF code. Client-only (imported from "use client" files).
import { useEffect, useSyncExternalStore } from "react";
import { applyFreshness } from "./freshness";
import type { CatalogueFile } from "./types";
import { fileFromWire, type CatalogueWireFile } from "./wire";

export type StoreState = { status: "idle" | "loading" } | { status: "ready"; file: CatalogueFile } | { status: "error"; error: string };

let state: StoreState = { status: "idle" };
let inflight: Promise<CatalogueFile> | null = null;
const listeners = new Set<() => void>();
const SERVER_STATE: StoreState = { status: "idle" };

function set(next: StoreState) {
  state = next;
  listeners.forEach((l) => l());
}

export function loadCatalogue(): Promise<CatalogueFile> {
  if (!inflight) {
    set({ status: "loading" });
    inflight = (async () => {
      const res = await fetch("/data/catalogue.json", { cache: "no-cache" });
      if (!res.ok) throw new Error(`catalogue.json → HTTP ${res.status}`);
      const file = fileFromWire((await res.json()) as CatalogueWireFile);
      return applyFreshness(file);
    })();
    inflight.then(
      (file) => set({ status: "ready", file }),
      (err) => {
        inflight = null;
        set({ status: "error", error: err instanceof Error ? err.message : String(err) });
      },
    );
  }
  return inflight;
}

export function retryCatalogue() {
  inflight = null;
  return loadCatalogue();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Starts the load after mount and re-renders when it settles. */
export function useCatalogue(): StoreState {
  const s = useSyncExternalStore(
    subscribe,
    () => state,
    () => SERVER_STATE,
  );
  useEffect(() => {
    loadCatalogue().catch(() => {});
  }, []);
  return s;
}

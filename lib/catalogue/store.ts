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

let scheduled = false;

/** Loads when the browser is idle after the page's own load, so the data file and the freshness check never
 *  compete with the first paint and the LCP image. Anything that needs the data now calls loadCatalogue(). */
export function scheduleCatalogueLoad() {
  if (scheduled || inflight || typeof window === "undefined") return;
  scheduled = true;
  const run = () => {
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    if (idle) idle(() => loadCatalogue().catch(() => {}), { timeout: 2000 });
    else setTimeout(() => loadCatalogue().catch(() => {}), 200);
  };
  if (document.readyState === "complete") run();
  else window.addEventListener("load", run, { once: true });
}

/** Subscribes to the store. `eager` loads at once; otherwise the load waits for idle time (see above). */
export function useCatalogue({ eager = false }: { eager?: boolean } = {}): StoreState {
  const s = useSyncExternalStore(
    subscribe,
    () => state,
    () => SERVER_STATE,
  );
  useEffect(() => {
    if (eager) loadCatalogue().catch(() => {});
    else scheduleCatalogueLoad();
  }, [eager]);
  return s;
}

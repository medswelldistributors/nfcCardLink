// Browser freshness (brief 5.5). Keeps prices and new products fresh between builds, normally for 1 Firestore read:
//   1. T = file.snapshotAt
//   2. GET meta/catalogue (1 read)
//        200, version <= T → done (only drop deletedIds still in the list)
//        200, version >  T → step 3, then drop deletedIds
//        404             → step 3 (no deletes known)
//        network error   → keep the snapshot
//   3. runQuery createdAt >= T and updatedAt >= T → merge by id → assignSlugs + sortForDisplay again
//   4. at most once per tab session: the result is cached in sessionStorage for 5 minutes
import { docId, getDocument, runQuery, val, type RestDoc } from "./firestore-rest";
import { assignSlugs, normTsMicro, sortForDisplay, toProduct } from "./normalize";
import type { CatalogueFile, Product } from "./types";
import { fromWire, toWire, type WireProduct } from "./wire";

/** meta/catalogue as read over REST. null = 404 (no admin write since the new site). */
export type Meta = { version: string | null; deletedIds: string[] } | null;

export type FreshnessIO = {
  getMeta: () => Promise<Meta>;
  runQuery: (field: "createdAt" | "updatedAt", since: string) => Promise<RestDoc[]>;
};

/** Pure: snapshot + meta + changed products → the fresh catalogue. Returns the same object when nothing changed. */
export function merge(snapshot: CatalogueFile, meta: Meta, deltas: Product[]): CatalogueFile {
  const deleted = new Set(meta?.deletedIds ?? []);
  const byId = new Map(snapshot.products.map((p) => [p.id, p]));
  let changed = false;
  for (const d of deltas) {
    if (deleted.has(d.id)) continue;
    byId.set(d.id, d); // replace in place (Map keeps the key's position) or add
    changed = true;
  }
  for (const id of deleted) if (byId.delete(id)) changed = true;
  if (!changed) return snapshot;
  return { ...snapshot, products: sortForDisplay(assignSlugs([...byId.values()])) };
}

/** Do we need the two delta queries? */
export const needsDeltas = (meta: Meta, T: string) => meta === null || !meta.version || meta.version > T;

/** Steps 2–3 with injectable I/O. */
export async function freshen(snapshot: CatalogueFile, io: FreshnessIO): Promise<{ file: CatalogueFile; meta: Meta; deltas: Product[]; failed: boolean }> {
  const T = snapshot.snapshotAt;
  let meta: Meta;
  try {
    meta = await io.getMeta();
  } catch {
    return { file: snapshot, meta: null, deltas: [], failed: true }; // network error: keep the snapshot silently
  }
  let deltas: Product[] = [];
  if (needsDeltas(meta, T)) {
    try {
      const [created, updated] = await Promise.all([io.runQuery("createdAt", T), io.runQuery("updatedAt", T)]);
      const seen = new Map<string, RestDoc>();
      for (const d of [...created, ...updated]) seen.set(docId(d), d);
      deltas = [...seen.values()].map(toProduct).filter((p) => p.name.trim() !== "");
    } catch {
      return { file: merge(snapshot, meta, []), meta, deltas: [], failed: true }; // queries failed: still apply known deletes
    }
  }
  return { file: merge(snapshot, meta, deltas), meta, deltas, failed: false };
}

// ---------------------------------------------------------------------------------------------------------------
// Browser glue: real REST I/O + the sessionStorage cache.

const CACHE_MS = 5 * 60 * 1000;
type Cached = { at: number; meta: Meta; deltas: WireProduct[] };

export const restIO: FreshnessIO = {
  async getMeta() {
    const doc = await getDocument("meta/catalogue", { cache: "no-store" });
    if (!doc) return null;
    const ids = val(doc.fields?.deletedIds);
    return {
      version: normTsMicro(val(doc.fields?.version)),
      deletedIds: Array.isArray(ids) ? ids.filter((x): x is string => typeof x === "string") : [],
    };
  },
  runQuery: (field, since) => runQuery(field, ">=", since, "catlogue", { cache: "no-store" }),
};

/** `next dev` makes no Firestore reads unless NEXT_PUBLIC_DEV_FRESHNESS=1 (every dev refresh would cost quota).
 *  Both values are inlined at build time, so a production build always runs the check. */
const SKIP_IN_DEV = process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_DEV_FRESHNESS !== "1";
let devNoticeShown = false;

export async function applyFreshness(file: CatalogueFile, io: FreshnessIO = restIO): Promise<CatalogueFile> {
  if (SKIP_IN_DEV) {
    if (!devNoticeShown) {
      devNoticeShown = true;
      console.info("[catalogue] dev mode: Firestore freshness is off, showing public/data/catalogue.json as is (NEXT_PUBLIC_DEV_FRESHNESS=1 turns it on)");
    }
    return file;
  }
  const key = `catalogue-fresh:${file.snapshotAt}`;
  try {
    const cached = JSON.parse(sessionStorage.getItem(key) ?? "null") as Cached | null;
    if (cached && Date.now() - cached.at < CACHE_MS) return merge(file, cached.meta, cached.deltas.map(fromWire));
  } catch {}

  const { file: fresh, meta, deltas, failed } = await freshen(file, io);
  if (failed) return fresh; // try again on the next page load
  try {
    sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), meta, deltas: deltas.map(toWire) } satisfies Cached));
  } catch {}
  return fresh;
}

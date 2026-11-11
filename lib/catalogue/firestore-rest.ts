// Firestore REST access. Runs at build time (Node) and in the browser. No Firebase SDK.
// In emulator mode it only ever talks to 127.0.0.1:8085 and refuses any project id that does not start with "demo-".

export type RestValue = {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  timestampValue?: string;
  nullValue?: null;
  arrayValue?: { values?: RestValue[] };
  mapValue?: { fields?: Record<string, RestValue> };
};

export type RestDoc = {
  name: string;
  fields?: Record<string, RestValue>;
  createTime?: string;
  updateTime?: string;
};

export type RestConfig = { base: string; key: string; emulator: boolean; projectId: string; host: string };

export function restConfig(): RestConfig {
  // Literal process.env.NEXT_PUBLIC_* reads, so Next inlines them into the browser bundle.
  const emulator = process.env.NEXT_PUBLIC_FIREBASE_EMULATOR === "1";
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "";
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "";
  if (!projectId) throw new Error("NEXT_PUBLIC_FIREBASE_PROJECT_ID is not set");
  if (emulator) {
    if (!projectId.startsWith("demo-")) throw new Error(`Emulator mode refuses project id "${projectId}": it must start with "demo-"`);
    return { base: `http://127.0.0.1:8085/v1/projects/${projectId}/databases/(default)/documents`, key: "", emulator, projectId, host: "127.0.0.1:8085" };
  }
  return {
    base: `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`,
    key: apiKey,
    emulator,
    projectId,
    host: "firestore.googleapis.com",
  };
}

/** REST value decoder (brief 5.4). Integers arrive as strings. */
export const val = (v: RestValue | undefined): unknown =>
  v == null
    ? null
    : "stringValue" in v
      ? v.stringValue
      : "integerValue" in v
        ? Number(v.integerValue)
        : "doubleValue" in v
          ? v.doubleValue
          : "booleanValue" in v
            ? v.booleanValue
            : "timestampValue" in v
              ? v.timestampValue
              : "arrayValue" in v
                ? (v.arrayValue?.values ?? []).map(val)
                : null; // nullValue and anything else → null

export const docId = (doc: RestDoc) => doc.name.slice(doc.name.lastIndexOf("/") + 1);

function withKey(url: string, cfg: RestConfig, extra = "") {
  const params = [cfg.key ? `key=${encodeURIComponent(cfg.key)}` : "", extra].filter(Boolean).join("&");
  return params ? `${url}${url.includes("?") ? "&" : "?"}${params}` : url;
}

export class RestError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function readJson(res: Response, what: string) {
  if (!res.ok) {
    let detail = "";
    try {
      detail = (await res.text()).slice(0, 300);
    } catch {}
    throw new RestError(`${what} → HTTP ${res.status} ${detail}`, res.status);
  }
  return res.json();
}

/** Lists every document of a collection, following nextPageToken (pageSize=300). */
export async function listAll(collection: string, init?: RequestInit): Promise<RestDoc[]> {
  const cfg = restConfig();
  const docs: RestDoc[] = [];
  let pageToken = "";
  do {
    const url = withKey(`${cfg.base}/${collection}?pageSize=300`, cfg, pageToken ? `pageToken=${encodeURIComponent(pageToken)}` : "");
    const json = await readJson(await fetch(url, init), `list ${collection}`);
    docs.push(...((json.documents as RestDoc[]) ?? []));
    pageToken = json.nextPageToken ?? "";
  } while (pageToken);
  return docs;
}

/** Reads one document. Returns null on 404. */
export async function getDocument(path: string, init?: RequestInit): Promise<RestDoc | null> {
  const cfg = restConfig();
  const res = await fetch(withKey(`${cfg.base}/${path}`, cfg), init);
  if (res.status === 404) return null;
  return (await readJson(res, `get ${path}`)) as RestDoc;
}

const OPS = { ">=": "GREATER_THAN_OR_EQUAL", ">": "GREATER_THAN", "<=": "LESS_THAN_OR_EQUAL", "<": "LESS_THAN", "==": "EQUAL" } as const;

/** One structured query on a timestamp field, e.g. runQuery("createdAt", ">=", T). */
export async function runQuery(field: string, op: keyof typeof OPS, isoTime: string, collection = "catlogue", init?: RequestInit): Promise<RestDoc[]> {
  const cfg = restConfig();
  const body = {
    structuredQuery: {
      from: [{ collectionId: collection }],
      where: { fieldFilter: { field: { fieldPath: field }, op: OPS[op], value: { timestampValue: isoTime } } },
    },
  };
  const res = await fetch(withKey(`${cfg.base}:runQuery`, cfg), {
    ...init,
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const rows = (await readJson(res, `runQuery ${field} ${op}`)) as { document?: RestDoc }[];
  return rows.flatMap((r) => (r.document ? [r.document] : []));
}

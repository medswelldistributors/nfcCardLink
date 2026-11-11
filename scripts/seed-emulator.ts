// Copies the live catalogue (public REST read, read-only) into the Firestore EMULATOR, and creates the test admin.
// Writes go ONLY to 127.0.0.1 / demo-medswell; anything else is refused.
// Usage: tsx scripts/seed-emulator.ts [--no-meta]
//   --no-meta  do not create meta/catalogue (by default it is created, as after the first admin write)
import { loadEnvLocal } from "./env";

const EMU_PROJECT = "demo-medswell";
const EMU_FIRESTORE = `http://127.0.0.1:8085/v1/projects/${EMU_PROJECT}/databases/(default)/documents`;
const EMU_FIRESTORE_RESET = `http://127.0.0.1:8085/emulator/v1/projects/${EMU_PROJECT}/databases/(default)/documents`;
const EMU_AUTH = "http://127.0.0.1:9099";
const ADMIN = { email: "admin@test.local", password: "test-pass-123" };

function assertEmulator(url: string) {
  if (!/^http:\/\/127\.0\.0\.1:(8085|9099)\//.test(url) || (url.includes("/projects/") && !url.includes(`/projects/${EMU_PROJECT}/`))) {
    throw new Error(`Refusing to write outside the emulator: ${url}`);
  }
}

async function emu(method: string, url: string, body?: unknown) {
  assertEmulator(url);
  const res = await fetch(url, {
    method,
    headers: { "content-type": "application/json", Authorization: "Bearer owner" }, // "owner" bypasses the emulator's rules
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${url} → HTTP ${res.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

async function main() {
  loadEnvLocal();
  assertEmulator(EMU_FIRESTORE);

  // ---- 1. read the live list (read-only, the same public read the site does) ----
  const liveProject = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "";
  const key = process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "";
  if (!liveProject || liveProject.startsWith("demo-") || !key) throw new Error("Set the live NEXT_PUBLIC_FIREBASE_PROJECT_ID and API key in .env.local");
  const liveBase = `https://firestore.googleapis.com/v1/projects/${liveProject}/databases/(default)/documents`;
  type Doc = { name: string; fields?: Record<string, unknown> };
  const docs: Doc[] = [];
  let pageToken = "";
  do {
    const url = `${liveBase}/catlogue?pageSize=300&key=${encodeURIComponent(key)}${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ""}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`live list → HTTP ${res.status}`);
    const json = (await res.json()) as { documents?: Doc[]; nextPageToken?: string };
    docs.push(...(json.documents ?? []));
    pageToken = json.nextPageToken ?? "";
  } while (pageToken);
  console.log(`[seed] read ${docs.length} live documents (read-only)`);

  // ---- 2. reset the emulator ----
  await emu("DELETE", EMU_FIRESTORE_RESET);
  await emu("DELETE", `${EMU_AUTH}/emulator/v1/projects/${EMU_PROJECT}/accounts`);

  // ---- 3. same ids, same field types (createdAt/updatedAt kept), in batches ----
  const emuName = (id: string) => `projects/${EMU_PROJECT}/databases/(default)/documents/catlogue/${id}`;
  for (let i = 0; i < docs.length; i += 300) {
    const writes = docs.slice(i, i + 300).map((d) => ({ update: { name: emuName(d.name.slice(d.name.lastIndexOf("/") + 1)), fields: d.fields ?? {} } }));
    await emu("POST", `${EMU_FIRESTORE}:commit`, { writes });
  }
  console.log(`[seed] wrote ${docs.length} documents to ${EMU_FIRESTORE}/catlogue`);

  if (!process.argv.includes("--no-meta")) {
    await emu("POST", `${EMU_FIRESTORE}:commit`, {
      writes: [
        {
          update: { name: `projects/${EMU_PROJECT}/databases/(default)/documents/meta/catalogue`, fields: { deletedIds: { arrayValue: {} } } },
          updateTransforms: [{ fieldPath: "version", setToServerValue: "REQUEST_TIME" }],
        },
      ],
    });
    console.log("[seed] created meta/catalogue { version: now, deletedIds: [] } (as after the first admin write)");
  }

  // ---- 4. the test admin ----
  const signUp = `${EMU_AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo`;
  assertEmulator(signUp);
  const res = await fetch(signUp, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...ADMIN, returnSecureToken: true }) });
  if (!res.ok) throw new Error(`signUp → HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
  console.log(`[seed] created auth user ${ADMIN.email}`);

  // ---- check ----
  const count = await emu("POST", `${EMU_FIRESTORE}:runAggregationQuery`, {
    structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: "catlogue" }] }, aggregations: [{ alias: "n", count: {} }] },
  });
  console.log(`[seed] emulator now holds ${count?.[0]?.result?.aggregateFields?.n?.integerValue ?? "?"} products`);
}

main().catch((err) => {
  console.error(`[seed] FAILED: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});

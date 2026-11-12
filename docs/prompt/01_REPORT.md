## 01 — Next.js catalogue: report

**Branch:** feat/nextjs-catalogue (15 local commits, not pushed)  **Next:** 16.4.6  **Products at build:** 664
**Date:** 2026-11-12

> **Urgent, separate from this work:** the old `login.html` ships the admin email **and password** pre-filled.
> It is public on the live site and in git history. Change that password in the Firebase console now. The new
> login page has empty fields.

### Phases

| Phase | Result | Notes |
|---|---|---|
| 0 Preflight, branch, "before" numbers | ✅ | Old site moved to `legacy/`, assets to `public/` |
| 1 Scaffold | ✅ | Next 16.4.6, static export, pinned packages |
| 2 Data layer | ✅ | `golden: order` OK |
| 3 Shell, styles, shared components | ✅ | Old CSS scoped with `:where(.page-…)` (deviation 6) |
| 4 Home | ✅ | |
| 5 Catalogue | ✅ | `golden: message` OK, byte-identical WhatsApp text |
| 6 Product, company, fallback pages | ✅ | |
| 7 Freshness, PDF, emulator | ✅ | `golden: freshness` 7/7, S10 green |
| 8 Admin pages | ✅ | `golden: parser` OK, S11 green, write shapes as 3.4 |
| 9 SEO | ✅ | `check:seo` OK |
| 10 Performance | ⚠️ | **LCP misses the budget** (3.2–3.7 s vs 2.5 s). Every other budget met. Stopped after two fix rounds (rule 4); the user chose to continue |
| 11 Docker image | ✅ | Plus `compose.yaml` (user request). Image larger than the brief's estimate, see Checks |
| 12 nginx + no-404 guard | ✅ | Guard passes, and fails on a planted bad link |
| 13 Smoke + side by side | ✅ / ⏳ | 13.1: 14/14 green. 13.2: **waiting for the user's ticks** |

### Before → after (Lighthouse mobile)

| Page | Perf | LCP | CLS | TBT | Bytes | Requests | A11y |
|---|---|---|---|---|---|---|---|
| / (live → new) | 84 → 92 | 3.4 → 3.3 s | 0 → 0 | 0 → 17 ms | 578 → 343 KB | 14 → 34 | 92 → 96 |
| /catlogue (live → new) | 14 → 93 | 12.4 → 3.2 s | 0.652 → 0 | 1051 → 5 ms | 10 247 → 457 KB | 41 → 31 | 87 → 96 |
| product page (new) | — → 91 | 3.5 s | 0 | 4 ms | 513 KB | 42 | 96 |

Budgets: Perf ≥ 90 ✅, CLS ≤ 0.05 ✅, TBT ≤ 200 ms ✅, `/catlogue` ≤ 600 KB ✅, ≤ 60 requests ✅, A11y ≥ 95 ✅,
**LCP ≤ 2.5 s ❌** (3.2–3.7 s across runs). The LCP element is a Cloudinary image. In the simulated slow 4G it
competes with ~190 KB of framework JS and 41 KB of Bootstrap CSS, plus the Cloudinary latency Lighthouse
observed from this network. Preloading 1 image instead of 4 changed nothing.

Scrolling the whole catalogue: today ≈ **674 MB** of images → new ≈ **7.9 MB**
(651 products have an image; 20 sampled: original PNG avg 1.04 MiB, new `w_480` `f_auto` avg 12.4 KiB).

Firestore reads per catalogue visit: today **664** → new **1** when nothing changed since the build (S10 d),
**3** after edits. On live data today it is **3**, because `meta/catalogue` does not exist yet; the first save
from the new admin pages creates it.

### Checks

- **golden:** order OK (664 products) · message OK (5 carts) · freshness OK (7 cases) · parser OK (4 fixtures)
- **check:seo:** OK · 886 pages scanned, 795 indexable, 91 noindex, 795 sitemap URLs
- **check:routes:** OK on the files inside the image · 891 pages, 13 310 internal links, 15 old URLs, 795 sitemap
  URLs. With one planted wrong slug it fails and names `/catlogue.html → /products/zz-wrong-slug`
- **10.1:** the scripts of `/catlogue` and a product page contain 0 × `FirebaseError`, `@firebase/`, `jsPDF`
  (all three exist in other chunks, so the grep can find them) · 4 image preloads on `/catlogue`, 0 on page 2
- **smoke S1–S11:** `npm run test:smoke` → **14 passed** (S1–S9 on the image with live data, S10 on the emulator
  build, S11 on `dev:emulator`). S7 page 1 matches the live PDF: header, columns, popular rows; row order
  follows the screen (D7)
- **Image size:** 34 MB compressed (what Railway pulls). `docker images` shows 210 MB because the containerd
  store counts compressed + unpacked. The site files are 99.8 MB, of which 52 MB are the RSC `.txt` files Next 16
  writes for client navigation (5 per page). That is above the brief's 60–90 MB estimate (a 671-page probe); it
  costs disk only, not memory
- **nginx memory:** 12.9–13.7 MiB

### Data notes for the owner

- **Slugs with a suffix:** `minisule-p-loose-250tab-sccmaj`, `venolok-aop6de`
- **Forms that fall into "Other"** (47 products, 28 forms): Syringe ×8, Roll ×5, Tape ×4, Scalp Vein Set ×2,
  Cotton ×2, Ointment ×2, Set ×2, Gloves ×2, and one each of Accessory, Swab, Test Card, "-", Kit, Disposable
  products, Test Strips, Salts, Eye / Ear Drops, Inhaler, Medical Device, Liquid, Bandage, (empty), Shampoo,
  IV Infusion, Dispersible Tablets, Infusion Set, Mouth Dissolving Tablets, Monitor. Some look like they belong
  to a category (Liquid, Dispersible Tablets, Mouth Dissolving Tablets, Eye / Ear Drops, IV Infusion,
  Ointment). Fixing the data or the map is the owner's call
- **Products without an image:** 12 — SAFEROXIM 250 tab, PHENSEDYL LM tab, LOVOLKEM 500 tab, Povibit solution
  500ml, KT 5 DERM 30g, DERMIKEM KT 5 15GM, SUMO GEL 30GM, AMIJECT 500 (MONO) inj, NKACIN 500 INJ, C ONE 1G inj,
  KETOKEM SHAMPOO 110ML (9+1 Free), NICOFLOX IV 100ML (most are "pre-order")
- **Developer email spelling differs between pages:** home footer `parmaraush1816@gmail.com`, catalogue footer
  `parmarayush1816@gmail.com`. Each was kept as it is

### Decisions applied (section 4) and any deviations

D1–D15 are applied as written (`SCHEMA_INCLUDE_PRICE = true`). Deviations:

1. **LCP budget missed** (Phase 10, above). Continued on the user's instruction.
2. **Lean data file:** `/data/catalogue.json` uses a lean wire format, 254 KB / 58 KB gzip.
3. **Freshness baseline:** `snapshotAt` also includes `meta/catalogue.version`. Without it, every visit after an
   admin save would cost 3 reads.
4. **Product titles** are fitted to 20–70 characters. The two VENOLOK products get an id suffix in the title.
5. **Home description** shortened to 154 characters ("our catalogue of" removed). The brief's text was 171
   against its own 160 limit.
6. **CSS scoping** with `:where(.page-…)`, so the old rules keep their priority over Bootstrap. Plain scoping
   broke the admin navbar.
7. **Login form** no longer pre-fills the admin email and password.
8. **Checkbox:** ticking it no longer also opens the quick view (an old bug).
9. **Package removed:** `@fortawesome/react-fontawesome` (unused; `Icon` draws the same Font Awesome SVGs).
10. **CHECK counting:** `grep -c` counts lines and the HTML is one line, so `grep -o … | wc -l` was used.
11. **Dockerfile:** under `docker compose`, `.env.local` reaches the build as a BuildKit secret, so no
    `--build-arg` flags are needed. Railway's build-arg path is unchanged and tested. The variable check uses
    `printenv`: BuildKit prints `RUN` lines with `$ARG` values filled in, so the brief's `test -n "$…"` wrote the
    API key into the build log (now 0 occurrences in all build logs).
12. **`compose.yaml`** (user request): project `medswell-catalogue`, container `medswell-catalogue` on 3398 from
    image `medswell-catalogue:01`. Later `up` / `start` reuse the same container. A `preview` profile
    (`medswell-catalogue-preview`, 3397) serves a local folder through the same nginx config. It replaces the
    brief's one-off `cat-emu`, `cat-perf`, `cat01` containers; the guard's failure test ran on 3397, not 3396.
13. **Playwright projects:** `container`, `emulator-build`, `emulator-dev`, so one `npm run test:smoke` sends
    each scenario to its own target and S10/S11 can never hit live data.

### Notes for the deploy (section 9)

- **Data refresh on Railway.** The fetch runs inside `RUN npm run build`. When no file changed, Docker may reuse
  that step from its cache. An empty commit changes nothing in the build context (`.git` is excluded), so it
  may not help. After a Redeploy, check that the Build Logs show a **new** fetch line. If not, disable the
  build cache for that deploy in Railway. Locally: `docker compose build --no-cache catalogue && docker compose up -d`.
- **Old admin vs new site.** Once a save from the new admin pages creates `meta/catalogue` (section 9 step 4
  does that), edits made through the **old** Netlify admin pages do not bump it. The Railway site then shows
  those edits, and deletes, only after the next rebuild. Until part 2, either redeploy after using the old
  admin, or use only the new admin.

### Owner checks still open (section 10)

All nine rows are open: Firestore rules (who may write), turning off sign-up, the Firebase plan, which repo and
branch Netlify deploys from, a square logo, keeping the price in structured data (D11), Search Console after
part 2, the Rich Results Test (inputs below), and the developer email spelling. Plus the admin password above.

### Rich Results Test input (HTML of 2 product pages, attached as files under docs/perf/)

- `docs/perf/rich-results-co-symoxyl-625-10tab.html`
- `docs/perf/rich-results-panvue-d-10tab.html`

Paste each into the Code tab of Google's Rich Results Test. Expect Product + BreadcrumbList.

### Running it locally (Docker)

```bash
docker compose up -d --build   # first run, or after a code change (fetches the live catalogue)
docker compose up -d           # start again: same container → http://localhost:3398
docker compose stop            # stop and keep the container (docker compose start brings it back)
```

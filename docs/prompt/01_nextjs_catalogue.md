# 01 — Catalogue: rebuild in Next.js as a static, SEO-ready site (Section D, part 1)

> Brief for the implementing agent. Save location: `docs/prompt/01_nextjs_catalogue.md` in the catalogue repo
> (`/Users/parmaraayush/Temp/Aniket/catlogue`).
> Written on 2026-11-11. The repo was on branch `main` at commit `1f9943d` ("improve filters"). Only `.DS_Store`
> was modified. **Plan only: no catalogue code was changed.**
>
> Everything in section 3 was checked read-only on 2026-11-11:
>
> - the live data, through the public Firestore REST API (664 products)
> - the live URLs on Netlify
> - the image weights on Cloudinary
> - a throw-away **Next.js 16.4.6** export probe that used the real data. It built 671 pages in ~10 s.
> - the nginx config in Phase 12, with a tested route checker. The probe passed every check, and the
>   checker caught a broken link and a missing page on purpose.
>
> Cost background lives in the backend repo: `learnings/railway-hosting-cost.md`, Parts 5, 6.4 and 6.11.
> This brief is **Section D, part 1**. The domain move (Netlify → Cloudflare DNS + Railway) is part 2 and is
> not in this brief.

---

## 0. Rules for you, the agent

1. **Repo.** Work only in `/Users/parmaraayush/Temp/Aniket/catlogue`. Do not edit any other repo.
   - The ERP frontend uses the same nginx pattern. You may read its brief for reference:
     `/Users/parmaraayush/Work/product/MedsWell/Billing_Frontend/Docs/prompt/07_frontend_static_export.md`.
2. **Branch.** Create `feat/nextjs-catalogue` from `main`.
   - At the end of each phase, after its CHECK passes, commit **locally on this branch** with the message
     `catalogue-next: phase N — <what>`.
   - **Never push. Never merge. Never commit on `main`.** `main` tracks `secondOrigin/main`
     (`medswelldistributors/nfcCardLink`), and the live site most likely deploys from it. Deploying is the
     user's job (section 9).
3. **Live data is read-only for you.**
   - You **may** read the live data through the public Firestore REST API. The public site does the same
     read on every visit.
   - You must **never write to the real Firebase project `medswell-distributors`.** That includes no admin
     test, no `firebase deploy`, no `firebase login` and no rules change.
   - Every add, update, delete and login test runs on the **Firebase Emulator Suite** with project id
     `demo-medswell` (Phase 8). Firebase SDKs refuse to reach production for a project id that starts with
     `demo-`, and the code adds its own guard on top.
4. **Work one phase at a time, in order,** and run each CHECK.
   - If a CHECK fails twice after fixing, **STOP**. Report the phase, the command and its full output.
   - Do not skip a CHECK, and do not weaken one so that it passes.
5. **Parity first.** Keep today's look (colours, layout, wording) and behaviour, except where section 4 says
   otherwise.
   - Do not invent marketing copy, claims, prices, opening hours, licence numbers or contact data.
   - Every business fact comes from section 3.6.
6. **Packages.** Use exactly the pinned versions in 5.2.
   - Do not add a package that is not listed there. If you really need one, STOP and ask.
7. **Secrets.** The Firebase web config is public by design, because it already ships in the browser.
   Still, never paste the API key into the report or a log.
8. **Node.** Run `export PATH=~/.nvm/versions/node/v22.22.1/bin:$PATH`. Put `NEXT_TELEMETRY_DISABLED=1` on
   every `next` command.
9. **Java (emulator).** The default `java` is 17. The current Firebase emulators need 21 or newer. Run
   `export JAVA_HOME=/Library/Java/JavaVirtualMachines/jdk-23.jdk/Contents/Home` before starting them.
10. **Docker** must be running for Phases 7 and 10–13 (`docker info`). If it is not, ask the user to start
    Docker Desktop and wait.
11. **Keep a work log** for the final report (section 11).

---

## 1. The goal in plain words

**Today** the catalogue is plain HTML + JS with Bootstrap from a CDN, served by Netlify. On every visit to
`/catlogue`, the browser:

- downloads the Firebase SDK
- reads **all 664 products** from Firestore, which is 664 billed reads per visit
- draws 664 cards, where each image is a **400 KB–1 MB PNG**
- loads jsPDF (~350 KB) up front, even if nobody clicks "Download PDF"

Google sees one page with a spinner. There are no product pages, no sitemap, no robots.txt and no
description.

**After this brief:**

- **Next.js App Router with `output: "export"`.** The site is built once into plain files, and **nginx on
  Railway** serves them. That costs ~8–15 MB of RAM, about $0.1/month. `next start` would cost ~$2/month and
  is **not allowed** (D1).
- **Every product gets its own page,** with its own title, description, image, Open Graph tags and
  structured data. So do every category and every company. Google can now index about 880 pages instead of one.
- **The catalogue page arrives with its first 24 products already in the HTML.** The rest load by
  **infinite scroll** from one static JSON file (~50 KB gzip).
- **Images come resized from Cloudinary**, about 50× smaller (3.2).
- **Public pages load no Firebase SDK.** A tiny version check (normally **1** Firestore read) keeps prices
  and new products fresh between builds (Phase 7).
- **The admin pages** (login, add, update, help) move into the same app. They keep using Firebase Auth +
  Firestore and write the **same data shape**, so the old Netlify site keeps working on the same data until
  the domain moves.

---

## 2. What must not break

**Hard rules:**

1. **Every URL that works today keeps working.** It answers either 200 or a 301 to its new home (5.6).
   - The QR code on printed cards encodes `https://medswelldistributors.in/`. This was decoded from
     `assets/Medswell_Site_QR.png`.
   - The PDF header prints `https://medswelldistributors.in/catlogue`.
   - Both must keep answering **200**.
2. **The WhatsApp order message is byte-identical for the same cart,** and it goes to `919904685222`.
   Phase 5 proves this with a golden test against the old code.
3. **The Firestore documents written by admin pages keep the same shape** (3.4). The old site reads the same
   collection until the domain moves.
4. **No in-app link and no page returns 404.** Phase 12's route checker proves it.
5. **`/` stays the NFC/QR profile card,** with the same look, the same buttons and the same "Add to Contact"
   behaviour.

**Feature parity.** Phase 13 compares the old site and the new one side by side.

| Area | Must work exactly as today |
|---|---|
| Home `/` | Banner, round profile photo, "MedsWell", "Aniket Parmar (Owner)", address, the buttons Add to Contact (copies the name, then opens the dialer), WhatsApp, Email and Catalogue, the footer "Your Trusted Health Partner", and the developer credit |
| Catalogue header | h1 "MedsWell Product Catalog", lead text, the search box, the "Download Full Catalog (PDF)" button |
| Filters | Pills All · Tablet · Capsule · Liquid · Cream & Gel · Injection · Powder & Sachet · Other, combined with search |
| Note | "Note: Prices may vary by up to ±5% depending on the order quantity." |
| Card | Image (with a "No Image" fallback), the Popular badge and the amber card style, name, `content (mg)`, MRP struck through, Rate, a checkbox that shows the quantity input and the unit select |
| Quick view | Clicking the image opens a dialog: image, Content, Form, Company, Strength/Vol, MRP struck through, "Your Rate" |
| Order | Floating "Place Order" button with a count badge → summary dialog → "Submit via WhatsApp" |
| PDF | Same header (logo, name, order URL, phone, ±5% line, QR), columns NO · NAME · COMPANY · CONTENT · MRP · RATE, popular rows amber + bold with a stripe, page numbers, file name `MedsWell_Catalogue_YYYY-MM-DD.pdf` |
| Empty and error states | "No products found" with its hint. A load error shows a Retry button |
| Login | Email + password, the show/hide eye, the per-code error messages, the loading state, then a redirect to Add Product |
| Add Product | Textarea, Paste and Clear buttons, a live block preview with the "N Products Found" counter, the same parse rules (3.3), validation per product, the results dialog (added and failed, with reasons), sequential writes |
| Update Product | Loads all products, type-to-search by name or company, select → form (name, company, content, form, mg, isPopular, mrp, rate, unitOfSale, unitName, imageUrl), validate, existence check, save, delete with a confirm step, toasts |
| Help | The same content. Its links point at the new admin URLs |
| Admin chrome | Navbar (Home, Catalogue, Add Product, Update Product, Help, Logout), the auth guard, logout |

---

## 3. Facts already checked (read-only, 2026-11-11)

### 3.1 The repo and the live site

- **Files:** about 6,100 lines of HTML/JS/CSS. There is no `package.json` and no build step.
  - `index.html`/`index.js`: the profile card.
  - `catlogue.html`/`product.js`/`pdfGenerator.js`: the catalogue.
  - `login.*`, `addProduct.*`, `updateProduct.*`, `help.*`, `adminNavbar.js`, `admin.css`: admin.
  - `firebase.js`, `services.firebase.js`, `helper.js`: data access and parsing.
  - `landingPage.html`, `README.md`, `STUDY_GUIDE.md`.
  - `assets/Card.jpg`, `assets/Medswell_Site_QR.png`, `products.numbers-Products-Big-Size.pdf`.
- **`ignr/` is git-ignored.** It holds local scripts and an old JSON export: 421 items, and the JSON is
  malformed. **Do not use it as a data source.**
- **Remotes.** `origin` = `ParmarAayush/catalogue`. `secondOrigin` = `medswelldistributors/nfcCardLink`.
  `main` tracks `secondOrigin/main`.
- **There is no `netlify.toml` and no `_redirects`.** Netlify serves the repo root as-is, with "pretty URLs".
  Live status codes on 2026-11-11:

| URL | Live status |
|---|---|
| `/`, `/catlogue`, `/catlogue.html`, `/login` | 200 |
| `/assets/card.jpg` and `/assets/Card.jpg` | Both 200 (Netlify ignores letter case; **nginx does not**) |
| `/README.md`, `/STUDY_GUIDE.md`, `/products.numbers-Products-Big-Size.pdf` | 200: public today |
| `/landingPage.html` | 301 → `/landingpage` |
| `/sitemap.xml`, `/robots.txt`, `/catalogue` | 404 |

- The catalogue page has a `<title>` but **no meta description**.
- `landingPage.html` is not linked from anywhere. It links to a missing `catlogueMessage.html`.

### 3.2 The data: Firestore collection `catlogue`, read through REST

- **664 documents,** in 3 REST pages at `pageSize=300`. An unauthenticated list with the web API key works:

  ```text
  GET https://firestore.googleapis.com/v1/projects/medswell-distributors/databases/(default)/documents/catlogue?pageSize=300&key=<apiKey>[&pageToken=…]
  ```

- **Field types,** counted over the 664 documents:

| Field | Types seen |
|---|---|
| `name`, `companyName`, `content`, `form`, `mg`, `unitOfSale`, `unitName` | string (664) |
| `rate` | integerValue 305, doubleValue 348, nullValue 11 |
| `mrp` | integerValue 508, doubleValue 149, nullValue 7 |
| `imageUrl` | string 652, null 12 |
| `isPopular` | boolean 463, **missing 201** (treat a missing value as `false`) |
| `createdAt` | timestamp 663, missing 1 |
| `updatedAt` | timestamp 463, missing 201 |
| `id` | string 663, missing 1. **Always use the document name as the id,** never this field |
| `unitsPerStrip` | 10 docs. Not used anywhere that matters (3.3) |

- **Counts:** 93 are popular. There are 164 distinct companies (after trim + uppercase) and 53 distinct
  `form` values.
- **Slug clashes:** taking `slugify(name)`, two names occur twice: `venolok` and `minisule-p-loose-250tab`.
- **Images:** all but one live at `https://res.cloudinary.com/dfvqt9wcy/image/upload/v<version>/<file>.png`.
  Five samples weighed **400 KB–1 MB** each. With `f_auto,q_auto,w_400` inserted after `/upload/`, the same
  images were **4–17 KB WebP**.
- **Size:** a lean JSON of every product with the fields the UI needs is 223 KB, or **50 KB gzipped**.
- **`meta/catalogue`** returns **404**, so it does not exist yet. A 404 and not a 403 means the rules allow
  public reads on that path.
- **Delta queries work without an index.** `POST …/documents:runQuery` with
  `createdAt >= 2026-11-01T00:00:00Z` returned 2 docs, and with `updatedAt >=` the same time it returned 6.
- **The browser may call these endpoints (CORS).** With `Origin: http://localhost:3398`, these all answered
  with `access-control-allow-origin` set to that origin: the list GET, the 404 GET for `meta/catalogue`, the
  `OPTIONS` preflight for `runQuery` (allowing `content-type`), and the `runQuery` POST.

### 3.3 Old behaviour that must be ported exactly

**Category map** (`product.js`). This is the single source of truth (D7):

```js
const CATEGORY_MAP = {
  tablet: ["tablet", "tablets", "tab"],
  capsule: ["capsule", "capsules", "caps"],
  liquid: ["syrup", "dry syrup", "suspension", "suspensions", "drops", "solution", "bottol", "nasal spray", "bottols", "syrups", "solutions", "drop", "spray"],
  "cream-gel": ["cream", "gel", "tube", "soap", "tubes", "tub"],
  injection: ["injection", "infusion", "ampoules", "vaccine", "respules", "injections", "infusions", "vaccines"],
  "powder-sachet": ["powder", "sachet", "pack", "powders", "schets", "packs"],
};
const CATEGORY_ORDER = ["tablet", "capsule", "liquid", "cream-gel", "injection", "powder-sachet", "other"];
// The category is "other" when (form || "").toLowerCase() is in no list. Note: no trim().
```

- **Display order:** a **stable** sort by the `CATEGORY_ORDER` index, applied to the Firestore order, which
  is **document id ascending**.
  - Compare ids with `<`/`>`, never with `localeCompare`. Firestore orders by byte value
    (`0-9` < `A-Z` < `a-z`).
  - `pdfGenerator.js` has a shorter map without the plurals, so its order differs from the UI today. The
    new PDF uses the shared map (D7).
- **Card text:** `` `${content} ${form ? `(${mg})` : ""}` `` (mg only when form is set). MRP shows as
  `MRP {mrp} ₹` (struck through), and rate as `Rate {rate} ₹`. Each shows only when it is truthy.
- **Unit options:** `unitOfSale.split("|").map(s => s.trim())`. The quantity input has `min=1`. The order
  list keeps the order in which items were ticked (Map insertion order).
- **The WhatsApp message.** Copy this loop verbatim into the golden test (Phase 5):

  ```js
  let message = "Hello MedsWell! I would like to place an order for:\n\n";
  selectedProducts.forEach((details, productName) => {
    message += `- ${productName}: ${details.quantity} ${details.unit}(s)\n`;
  });
  const whatsappURL = `https://wa.me/919904685222?text=${encodeURIComponent(message)}`;
  // window.open(whatsappURL, "_blank")
  ```

  `totalText` and `calculateTotalUnits` in the old code are computed but never used in the message. Do not
  port them.
- **The PDF** (`pdfGenerator.js`). Copy every value in `PDF_CONFIG` (colours, font sizes, column
  percentages), `drawHeader` (four lines of text, logo `addImage(…,"JPEG",3,4,35,22)`, QR
  `addImage(…,"PNG",pageWidth-23,4,20,20)`, header height 32), the popular-row styling (fill
  `[254,243,199]`, bold, an amber stripe `[245,158,11]` 1.2 mm wide left of column 0) and the page numbers.
  - The logo path in the old code is `./assets/card.jpg`, but the file is `Card.jpg`.
- **The parser** (`helper.js` `parseBulkProducts`). Port it exactly:
  - Split blocks on `/\n\s*\n/`, then trim each line and drop trailing empty lines.
  - A block with **fewer than 9 lines** is skipped silently.
  - The fields are, in order: name, companyName, content, form, mg, mrp, rate, unitOfSale, unitName, and an
    optional imageUrl.
  - `mrp`/`rate`: `"-"` or empty → `null`, otherwise `Number(...)`.
  - **`unitOfSale` is forced to `"PCS|BOX"`,** whatever line 8 says.
  - `imageUrl` defaults to `null`. `id` = `name.toLowerCase().replace(/\s+/g, "")`, and
    `addProduct` overwrites it.
- **Validation** (`validateProductForm`): `name`, `unitOfSale` and `unitName` are required. `imageUrl`,
  when given, must be `http:` or `https:`. Error texts look like `"<field> is required"` and
  `"<field> must be a valid URL (https://...)"`.
- **Login errors:**
  - `auth/invalid-credential`, `auth/wrong-password` or `auth/user-not-found` → "Invalid email or password."
  - `auth/too-many-requests` → "Too many failed attempts. Please try again later."
  - `auth/network-request-failed` → "Network error. Please check your connection."
  - Anything else → "Login failed. Please try again."
  - The form checks fields first: email required, valid email, password required, password at least 6
    characters.
- **Admin search** (Update Product): `name` or `companyName` includes the lowercased, trimmed query. An empty
  query shows "Start typing to search products...".

### 3.4 Firestore write shapes (must stay identical)

| Action | Call today | Fields written |
|---|---|---|
| Add | `setDoc(doc(collection(db,"catlogue")), {...parsed, id: docRef.id, createdAt: serverTimestamp()})` | name, companyName, content, form, mg, mrp, rate, unitOfSale (`"PCS|BOX"`), unitName, imageUrl, id, createdAt. **`isPopular` is not written on add** |
| Update | `getDoc` (exists?) → `updateDoc(ref, {...fields, updatedAt: serverTimestamp()})` | name, companyName, content, form, mg, isPopular, mrp, rate, unitOfSale, unitName, imageUrl (`""` → `null`), updatedAt |
| Delete | `confirm(...)` → `deleteDoc(ref)` | — |

**New in this brief:** after each successful write, the admin pages also set `meta/catalogue` (Phase 7).
Product documents themselves do not change shape.

### 3.5 Probe results (scratch copy, not in this repo)

- **Build:** Next **16.4.6** + React **19.3.1** with `output: "export"`, `trailingSlash: false`, a custom
  image loader, `next/font/google` (Poppins), `app/sitemap.ts` and `app/robots.ts` with
  `dynamic = "force-static"`, and `generateStaticParams` + `dynamicParams = false` for 664 products. It built
  **671 pages in ~10 s**, and `out/` was 25 MB.
- **Export layout:** `out/catlogue.html`, `out/products/<slug>.html`, and also a **folder**
  `out/products/<slug>/` holding the RSC `.txt` files. So a request for `/x/` hits a folder with no index
  file, and nginx answers 403. Phase 12's config strips trailing slashes for this reason.
- **Nested routes** `/catlogue/page/[n]`, `/catlogue/[category]` and `/catlogue/[category]/page/[n]` built
  and served. The static `page` folder wins over `[category]`.
- **Sitemap and canonical:** `sitemap.xml` lists absolute `https://medswelldistributors.in/...` URLs with
  `lastmod`. The canonical tags came out absolute through `metadataBase`.
- **nginx `1.27-alpine` with the Phase 12 config:**
  - All checks passed, including: unknown `/products/<x>` → **404 status with the fallback page as the
    body**, `.up.railway.app` host → `X-Robots-Tag: noindex, nofollow`, real domain → no such header,
    `www` → 301 to the apex, `/x/` → 301 `/x`.
  - It used **11–15 MiB** of memory.
- **A bug found and fixed in the probe:** `location = /index.html { return 301 /; }` together with nginx's
  `index` directive made `/` redirect to itself in a loop. The config now serves `/` through
  `location = / { try_files /index.html =404; }`.
- **The route checker** (Phase 12) passed on the probe. It failed, as it should, when one product page was
  deleted and when one link was changed to a wrong slug.
- **Node's `fetch` drops a custom `Host` header,** so the checker uses `node:http`.

### 3.6 Business facts (use exactly these, invent nothing)

| Fact | Value |
|---|---|
| Name | "MedsWell Distributors". The pages say "MedsWell", and the PDF says "Medswell Distributors" (keep each as it is) |
| Owner line | "Aniket Parmar (Owner)" |
| Address | 766/9, J.S.D Complex, Near Bus Stand, SURKHAI. Ta: chikhli, Di:Navsari, Pin code: 396560 (Gujarat, India) |
| Phone / WhatsApp | +91 99046 85222 (`wa.me/919904685222`, `tel:+919904685222`) |
| Email | `medswelldistributors@gmail.com` |
| Site | `https://medswelldistributors.in` |
| Banner image | `https://res.cloudinary.com/dfvqt9wcy/image/upload/v1761466012/background_Logo_oc9z5i.png` |
| Profile photo | `https://res.cloudinary.com/dfvqt9wcy/image/upload/v1761197901/Profile_a_etfskk.jpg` |
| Developer credit | Copy the footer block of each old page **exactly**, links included. The two pages use different email spellings. Keep each as it is and list the difference in the report |
| Not in the repo | Opening hours, GSTIN, drug licence, geo coordinates, a logo square. **Leave them out** |

---

## 4. Decisions taken (defaults; the user may change any before you start)

| # | Decision | Default | Why |
|---|---|---|---|
| D1 | Hosting | Static export + nginx on Railway. **No** `next start`, API routes, middleware, Server Actions, ISR or `next/headers` | ~$0.1 vs ~$2/month |
| D2 | Canonical host and paths | `https://medswelldistributors.in`: no `www`, no trailing slash. The catalogue **stays at `/catlogue`** | The printed PDF and today's Google results use it |
| D3 | Product URL | `/products/<slug>`, where slug = `slugify(name)`. On a clash, the **older** product (by `createdAt`, then id) keeps the plain slug, and each newer one gets `-<first 6 chars of its doc id, lowercased>`. Any clash left after that fails the build | Readable, and existing URLs stay stable when a duplicate is added |
| D4 | Data freshness | A build-time snapshot, plus the `meta/catalogue` version doc, plus a delta fetch (Phase 7). No automatic rebuild in this brief | Admin edits show at once without 664 reads per visit |
| D5 | Styling | Bootstrap 5 **CSS** from npm plus the existing custom CSS. **No Bootstrap JS**: small React components with native `<dialog>` instead. Font Awesome as tree-shaken SVG icons | Same look, much less JS |
| D6 | Search fields | name, content **and companyName**, lowercased and trimmed | The placeholder already promises "brand". Today only name and content are searched |
| D7 | Category map | One shared map, the `product.js` one (3.3), used by the UI **and** the PDF | Today the PDF order differs from the UI |
| D8 | Order inside a category | Unchanged: document id order | Parity. "Popular first, then A–Z" is listed under Later |
| D9 | Auth redirect | A logged-out visitor on an admin page goes to `/login`. Today it goes to `/` | That is what the code meant |
| D10 | `landingPage.html` | Not ported. A 301 to `/` | An orphan page with placeholder copy |
| D11 | Price in structured data | The Product JSON-LD includes an `Offer` with the **rate** in INR, only when a rate exists, and without `availability`. A constant `SCHEMA_INCLUDE_PRICE = true` in `lib/site.ts` | The prices are already public on the page. Without an offer, Google shows no product snippet. The owner can switch it off |
| D12 | Public files | Only `public/` is served. `README.md`, `STUDY_GUIDE.md` and the old `.js` files stop being public. `assets/*` and `products.numbers-Products-Big-Size.pdf` keep their paths | Don't leak docs. Don't break old links |
| D13 | Cart | Kept in `localStorage` under `medswell-cart-v1`, keyed by **product id**, with a "Clear order" button in the order dialog | Users now move between pages. Name keys clash (D3), and a saved cart needs a way to empty it |
| D14 | Company pages | `/companies/<slug>` for every company, plus a `/companies` A–Z index. A company with **1 product** gets `noindex` and stays out of the sitemap | Searches like "<brand> distributor Navsari" without thin pages |
| D15 | Footer links | Add one small text row: Home · Catalogue · Companies | Crawl paths. The only visible addition to the public pages besides product/company pages |

---

## 5. Target design

### 5.1 How it works

```text
BUILD (on Railway, on every deploy)                     BROWSER
───────────────────────────────────                     ─────────────────────────────────────────────────────
scripts/fetch-catalogue.ts                               /catlogue.html: the first 24 cards are in the HTML
  └─ Firestore REST, public read, 3 requests              ├─ after hydration: GET /data/catalogue.json (~50 KB gz)
      └─ normalize → category → slug → order              │     → infinite scroll, search, filters, PDF, cart
          └─ public/data/catalogue.json                   └─ freshness: GET meta/catalogue (1 read)
                │                                               └─ only if newer than the build:
             next build → out/*.html → nginx                       runQuery createdAt ≥ T, updatedAt ≥ T
                                                                   → merge changed products, drop deletedIds

ADMIN (/login, /admin/*): Firebase Auth + Firestore SDK → writes to catlogue/*, then bumps meta/catalogue
```

### 5.2 Packages (pin these exact versions)

| dependencies | version | | devDependencies | version |
|---|---|---|---|---|
| next | 16.4.6 | | typescript | 5.9.3 |
| react, react-dom | 19.3.1 | | @types/react, @types/react-dom | 19.3.0 |
| bootstrap | 5.3.8 (CSS only) | | @types/node | 22.20.5 |
| firebase | 13.2.0 (admin pages only) | | tsx | 4.23.15 |
| jspdf | 4.2.1 (loaded on click) | | @playwright/test | 1.65.0 (uses the installed Google Chrome: `channel: "chrome"`) |
| jspdf-autotable | 5.0.9 | | | |
| @fortawesome/fontawesome-svg-core, free-solid-svg-icons, free-brands-svg-icons | 7.3.1 | | | |
| @fortawesome/react-fontawesome | 3.5.0 | | | |

**Run these with `npx`. Do not put them in `package.json`:**

- `firebase-tools@15.35.0` (the emulators)
- `lighthouse@13.6.0`

**Do not use:** TypeScript 7, Tailwind, react-bootstrap, a UI kit, next-sitemap, a state library, or an
analytics or tracking script.

### 5.3 Folder layout

```text
app/
  layout.tsx                      <html lang="en">, Poppins (next/font), Bootstrap CSS, globals, CartProvider
  page.tsx                        /                (profile card)
  not-found.tsx                   → out/404.html   (noindex, links to Home and Catalogue, plus a search box)
  catlogue/page.tsx               /catlogue        (all, page 1)
  catlogue/page/[n]/page.tsx      /catlogue/page/2 …
  catlogue/[category]/page.tsx    /catlogue/tablet …
  catlogue/[category]/page/[n]/page.tsx
  products/[slug]/page.tsx        /products/<slug>
  product-fallback/page.tsx       noindex shell for products newer than the build (nginx serves it on 404)
  companies/page.tsx              /companies (A–Z)
  companies/[slug]/page.tsx
  login/page.tsx
  admin/layout.tsx                noindex metadata + a client auth guard + the admin navbar
  admin/add-product/page.tsx
  admin/update-product/page.tsx
  admin/help/page.tsx
  sitemap.ts, robots.ts
components/   catalogue/*, product/*, layout/*, admin/*, ui/* (Dialog, Icon, ProductImage, JsonLd, Toast)
lib/
  site.ts                         every fact from 3.6 and the constants (PAGE_SIZE = 24, WhatsApp number …)
  catalogue/types.ts              Product, CatalogueFile
  catalogue/firestore-rest.ts     REST list / get / runQuery + value decoder (build AND browser)
  catalogue/normalize.ts          REST doc → Product; assignSlugs(); sortForDisplay()
  catalogue/categories.ts         CATEGORY_MAP, CATEGORY_ORDER, labels, categoryOf(form)
  catalogue/search.ts             filter(list, {category, query})
  catalogue/build-data.ts         build time only: reads public/data/catalogue.json once
  catalogue/freshness.ts          browser: meta check + delta merge (Phase 7)
  cart.ts                         localStorage cart + buildOrderMessage() + whatsappUrl()   (pure functions)
  pdf.ts                          dynamic import of jspdf + jspdf-autotable
  cloudinary-loader.ts, cloudinary.ts   next/image loader, OG image URL helper
  seo.ts                          metadata helpers + JSON-LD builders
  firebase/client.ts              admin only: init, the emulator switch, the "demo-" guard
  firebase/products.ts            addProduct / updateProduct / deleteProduct (3.4 shapes) + bumpCatalogueVersion
  parse-bulk.ts, validation.ts    exact ports of helper.js
scripts/
  fetch-catalogue.ts              prebuild: writes public/data/catalogue.json
  seed-emulator.ts                copies the live data (read-only) into the emulator
  check-golden.ts                 old vs new: message, parser, order, freshness merge
  check-seo.mjs                   scans out/ for SEO rules
  check-routes.mjs                the no-404 guard (Phase 12, tested code)
tests/smoke/*.spec.ts             Playwright scenarios (Phase 13)
nginx/default.conf.template, nginx/common-headers.conf, Dockerfile, .dockerignore
firebase.json, firestore.rules    emulator only (Phase 8). Never deployed by you
public/assets/Card.jpg, public/assets/Medswell_Site_QR.png, public/products.numbers-Products-Big-Size.pdf
public/data/catalogue.json        generated and git-ignored
legacy/                           the old site, moved in Phase 0. Reference only, never served
docs/prompt/                      this brief
```

### 5.4 Data model

```ts
// lib/catalogue/types.ts
export type CategoryKey = "tablet" | "capsule" | "liquid" | "cream-gel" | "injection" | "powder-sachet" | "other";
export type Product = {
  id: string;               // the Firestore document id (from doc.name), never the `id` field
  slug: string;             // D3
  name: string;
  companyName: string;      // "" when missing
  companySlug: string;      // slugify(companyName.trim().toUpperCase()) — the same company always maps to one slug
  content: string;
  form: string;
  mg: string;
  mrp: number | null;
  rate: number | null;
  unitOfSale: string;
  unitName: string;
  imageUrl: string | null;
  isPopular: boolean;       // missing → false
  category: CategoryKey;    // categoryOf(form), the 3.3 rules
  createdAt: string | null; // ISO
  updatedAt: string | null; // ISO
};
export type CatalogueFile = {
  snapshotAt: string;       // the max of createdAt/updatedAt over all products: server time, not the build machine's clock
  builtAt: string;          // the build machine's time, for display and logs only
  products: Product[];      // already in display order (3.3)
};
```

```ts
// lib/catalogue/normalize.ts — slug rules (D3)
export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
   .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "product";
// assignSlugs(products): go oldest first (createdAt ?? "", then id). The first product to want a base slug gets it.
// Each later one gets `${base}-${id.slice(0, 6).toLowerCase()}`. If that is taken too, throw: the build fails.
```

The **same** `normalize.ts` runs at build time and in the browser. So a product added after the build gets
the same slug in the browser that the next build will give it.

**REST value decoder** (tested on the live data):

```ts
const val = (v: any) =>
  "stringValue" in v ? v.stringValue :
  "integerValue" in v ? Number(v.integerValue) :   // REST sends integers as strings
  "doubleValue" in v ? v.doubleValue :
  "booleanValue" in v ? v.booleanValue :
  "timestampValue" in v ? v.timestampValue : null; // nullValue and anything else → null
```

### 5.5 Freshness (built in Phase 7)

**The version doc:** `meta/catalogue` = `{ version: Timestamp, deletedIds: string[] }`.

**Admin pages:** after **every** successful add, update or delete, write:

```ts
setDoc(doc(db, "meta", "catalogue"),
       { version: serverTimestamp(), ...(deletedId ? { deletedIds: arrayUnion(deletedId) } : {}) },
       { merge: true });
```

If that write fails, show a warning toast ("Saved. The website may take until the next build to show it.")
and **do not** undo the product write.

**Browser** (catalogue pages, product pages, the fallback page and the PDF all use the same store):

1. Let `T = file.snapshotAt`.
2. Send `GET meta/catalogue` over REST. That is **1 read**.
   - **200 and `version <= T`:** done. Only drop any `deletedIds` that are still in the list.
   - **200 and `version > T`:** go to step 3, then drop the `deletedIds`.
   - **404:** go to step 3. No deletes are known.
   - **A network error:** keep the snapshot silently.
3. Run `runQuery` twice: `createdAt >= T` and `updatedAt >= T`. Each costs 1 read, or one per match when
   there are matches.
   - Normalize the results and merge them by id: replace an existing product, or add a new one.
   - Then run `assignSlugs` and `sortForDisplay` again.
4. Run this **at most once per tab session.** Cache the result in `sessionStorage` under
   `catalogue-fresh:<snapshotAt>` for 5 minutes, so moving between pages costs no extra reads.

`deletedIds` grows slowly, by one id per delete. That is fine for years. The build ignores it, because the
snapshot is the truth at build time.

### 5.6 URL map

| URL | Today | New |
|---|---|---|
| `/` | 200 profile | 200 profile (same look) |
| `/index.html`, `/index` | 200 | 301 → `/` |
| `/catlogue` | 200 | 200: all products, page 1 |
| `/catlogue.html` | 200 | 301 → `/catlogue` |
| `/catalogue` | 404 | 301 → `/catlogue` |
| `/catlogue/page/<n>` | — | 200 for n = 2…last |
| `/catlogue/<category>`, `/catlogue/<category>/page/<n>` | — | 200 (the 7 keys from 3.3) |
| `/products/<slug>` | — | 200 |
| `/products/<not built yet>` | — | **404 status**, but the fallback page shows the product if fresh data has it |
| `/companies`, `/companies/<slug>` | — | 200 |
| `/login` | 200 | 200 |
| `/login.html` | 200 | 301 → `/login` |
| `/addProduct.html`, `/addProduct` | 200 | 301 → `/admin/add-product` |
| `/updateProduct.html`, `/updateProduct` | 200 | 301 → `/admin/update-product` |
| `/help.html`, `/help` | 200 | 301 → `/admin/help` |
| `/landingPage.html`, `/landingpage` | 301 / 200 | 301 → `/` |
| `/assets/Card.jpg`, `/assets/Medswell_Site_QR.png`, `/products.numbers-Products-Big-Size.pdf` | 200 | 200 |
| `/assets/card.jpg` | 200 (case-insensitive) | 301 → `/assets/Card.jpg` |
| `/sitemap.xml`, `/robots.txt` | 404 | 200 |
| `/README.md`, `/STUDY_GUIDE.md`, old `*.js` | 200 | 404 (on purpose, D12) |
| Any `/x/` | — | 301 → `/x` |
| `www.medswelldistributors.in/*` | — | 301 → `https://medswelldistributors.in/*` |

---

## 6. Phases

### Phase 0 — Preflight, branch, and the "before" numbers

0.1 Check the tree:

```bash
git status --short
```

Expect only ` M .DS_Store` and `?? docs/` (this brief). If anything else shows, **STOP** and ask.

0.2 Create the branch. The untracked brief comes along:

```bash
git switch -c feat/nextjs-catalogue main
```

0.3 Measure the live site **before** anything changes. You need these numbers for the report.

```bash
mkdir -p docs/perf
for p in "" "catlogue"; do
  npx -y lighthouse@13.6.0 "https://medswelldistributors.in/$p" --form-factor=mobile \
    --only-categories=performance,accessibility,best-practices,seo --quiet \
    --chrome-flags="--headless=new" --output=json --output-path="docs/perf/before-${p:-home}.json"
done
```

Record per page: the Performance, Accessibility and SEO scores, LCP, CLS, TBT, `total-byte-weight` and the
number of network requests.

0.4 Move the old site out of the way. **Keep its history.**

```bash
mkdir -p legacy public
git mv *.html *.js admin.css README.md STUDY_GUIDE.md .prettierrc legacy/
git mv assets public/assets
git mv products.numbers-Products-Big-Size.pdf public/
git rm --cached -q .DS_Store 2>/dev/null || true
```

Then write `.gitignore`:

```text
/ignr
node_modules
.next
out
public/data/
.env*.local
.DS_Store
docs/perf/*.json
docs/perf/screens/
playwright-report/
test-results/
```

**CHECK:**

- `git status --short` shows only renames, the `.DS_Store` removal and `.gitignore`.
- `ls` shows `legacy/ public/ docs/ .gitignore`. `ignr/` is still on disk.

Commit.

### Phase 1 — Scaffold

1.1 Write `package.json` with the exact versions from 5.2, then run `npm install`, which writes the lock
file. Scripts:

```json
{
  "fetch-data": "tsx scripts/fetch-catalogue.ts",
  "prebuild": "npm run fetch-data",
  "predev": "npm run fetch-data -- --if-missing",
  "build": "next build",
  "dev": "next dev -p 3300",
  "typecheck": "tsc --noEmit",
  "golden": "tsx scripts/check-golden.ts",
  "check:seo": "node scripts/check-seo.mjs",
  "check:routes": "node scripts/check-routes.mjs",
  "emulators": "firebase-tools emulators:start --only firestore,auth --project demo-medswell",
  "seed:emulator": "tsx scripts/seed-emulator.ts",
  "dev:emulator": "NEXT_PUBLIC_FIREBASE_EMULATOR=1 NEXT_PUBLIC_FIREBASE_PROJECT_ID=demo-medswell next dev -p 3301",
  "build:emulator": "NEXT_PUBLIC_FIREBASE_EMULATOR=1 NEXT_PUBLIC_FIREBASE_PROJECT_ID=demo-medswell npm run build",
  "test:smoke": "playwright test"
}
```

`emulators` runs through `npx firebase-tools@15.35.0` (5.2). Write it that way in the script.

1.2 `next.config.ts`:

```ts
import type { NextConfig } from "next";
const config: NextConfig = {
  output: "export",
  trailingSlash: false,
  reactStrictMode: true,
  images: {
    loader: "custom",
    loaderFile: "./lib/cloudinary-loader.ts",
    // Few widths = few Cloudinary derived images (the free plan counts transformations).
    deviceSizes: [320, 480, 640, 768, 1080],
    imageSizes: [96, 160, 240],
  },
};
export default config;
```

1.3 Set up `tsconfig.json`: `strict: true`, `paths: { "@/*": ["./*"] }`, and exclude `legacy`, `ignr` and
`out`.

1.4 Write `.env.example`, then create `.env.local` from it. Take the API key from `legacy/firebase.js`.

```text
NEXT_PUBLIC_SITE_URL=https://medswelldistributors.in
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=medswell-distributors.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=medswell-distributors
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=medswell-distributors.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=207712114844
NEXT_PUBLIC_FIREBASE_APP_ID=1:207712114844:web:60c53cb6eb19f988637559
```

**Never put `NEXT_PUBLIC_FIREBASE_EMULATOR` in any `.env*` file.** Only the `*:emulator` npm scripts set it.

1.5 Write `app/layout.tsx`:

- `<html lang="en">`
- Poppins through `next/font/google`, weights 400/500/600/700, `display: "swap"`
- `import "bootstrap/dist/css/bootstrap.min.css"`, then `app/globals.css`
- the Font Awesome core CSS with `config.autoAddCss = false`
- `metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL)` and the title template
  `"%s | MedsWell Distributors"`
- a `viewport` export with `themeColor: "#0d2c54"`
- a preconnect to `https://res.cloudinary.com`, through `preconnect()` from `react-dom`

Add a placeholder `app/page.tsx`.

**CHECK:**

- `npm run build` passes. Phase 2 has not written the fetch script yet, so stub `prebuild` for now or run
  `npx next build`.
- `out/index.html` exists.
- `grep -c "fonts.googleapis.com" out/index.html` prints `0`, because the font is self-hosted.

Commit.

### Phase 2 — Data layer

2.1 Write `lib/catalogue/firestore-rest.ts`:

- `listAll(collection)` follows `nextPageToken`, with `pageSize=300`.
- `getDocument(path)` returns `null` on 404.
- `runQuery(field, op, isoTime)`.
- Base URL:
  - Production: `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`.
  - When `NEXT_PUBLIC_FIREBASE_EMULATOR=1`: `http://127.0.0.1:8085/v1/projects/demo-medswell/databases/(default)/documents`.
    In that mode, **throw** if `projectId` does not start with `demo-`.
- Append the API key as `?key=` in production only.

2.2 Write `lib/catalogue/categories.ts` (3.3, verbatim) and `normalize.ts`: `toProduct`, `assignSlugs`
(D3) and `sortForDisplay` (id ascending by byte order, then a stable category sort).

2.3 Write `scripts/fetch-catalogue.ts` (prebuild):

- Read the `NEXT_PUBLIC_*` variables. If `.env.local` exists, load it with `process.loadEnvFile`, but **only
  for keys that are not already set**. Command-line values must win.
- List all products → normalize → assign slugs → sort → write `public/data/catalogue.json` (minified).
- Print:
  - the Firestore host it read from
  - the total count, the popular count and the number of companies
  - the count per category
  - every slug that got an id suffix
  - the products without an image
  - the distinct `form` values that fall into "other", with their counts
- **Exit 1 when:**
  - any HTTP call fails
  - 0 products come back
  - a slug clash survives
  - a product has an empty name
- With `--if-missing`, do nothing when the file already exists.

2.4 Write `lib/catalogue/build-data.ts`. It reads the JSON once and offers `all()`, `byCategory(key)`,
`bySlug(slug)`, `companies()`, `byCompany(slug)` and `pageOf(list, n)`. Import it only from server
components (pages, layouts, `generateStaticParams`, `generateMetadata`), never from a `"use client"` file.

2.5 Write the first part of `scripts/check-golden.ts`, the **order test**:

- Take the raw REST list.
- Apply the **old** algorithm: copy `getCategoryOrder` from `legacy/product.js`, then `Array.prototype.sort`
  over the list in id order.
- Apply the new one.
- Both id sequences must be equal.

**CHECK:**

- `npm run fetch-data` prints the live count (664 on 2026-11-11, maybe more now) and **two** suffixed slugs:
  `venolok-…` and `minisule-p-loose-250tab-…`.
- The file is ~200–250 KB.
- `npm run golden` prints `order: OK`.

Commit.

### Phase 3 — Shell, styles and shared components

3.1 **CSS.** Copy the old styles **verbatim** into three files:

- `styles/home.css`, from the `<style>` of `index.html`
- `styles/catalogue.css`, from `catlogue.html`
- `styles/admin.css`, from `admin.css` plus the inline styles of the admin pages

Scope each file under a wrapper class (`.page-home`, `.page-catalogue`, `.page-admin`), so the variables
don't leak. The catalogue page sets `--brand-secondary: #f0f5ff`, while the home page uses `#21b2a6`. Move
the `:root` variables onto each wrapper.

3.2 Write `components/ui/Dialog.tsx`:

- native `<dialog>` with `showModal()`
- Esc and a backdrop click close it
- focus returns to the trigger
- Bootstrap's `.modal-content` / `.modal-header` look

3.3 Write `components/ui/Icon.tsx`. Collect every `fa-…` class used in `legacy/` (`grep -oh "fa-[a-z-]*"`).
Map each to an SVG icon from the pinned Font Awesome packages. Import only the icons you use.

3.4 Write `components/ui/ProductImage.tsx`:

- `next/image` with the custom loader. The box is square (`width={400} height={400}`, `object-fit: contain`
  inside the old fixed-height container).
- Set `sizes` to match the grid: `(max-width: 575px) 100vw, (max-width: 767px) 50vw, (max-width: 1199px) 33vw, 25vw`.
- `priority` only on the first 4 cards of page 1. Every other image is lazy.
- When `imageUrl` is null or loading fails, show the old "No Image" SVG.

`lib/cloudinary-loader.ts`:

```ts
export default function cloudinaryLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  if (!src.includes("res.cloudinary.com") || !src.includes("/upload/")) return src; // pass other hosts through untouched
  return src.replace("/upload/", `/upload/f_auto,q_${quality ?? "auto"},c_limit,w_${width}/`);
}
```

3.5 Write `components/layout/SiteFooter.tsx` (the developer credit verbatim, plus the D15 links) and
`components/ui/JsonLd.tsx`. The latter renders `<script type="application/ld+json">` with
`JSON.stringify(data).replace(/</g, "\\u003c")`.

**CHECK:**

- `npm run typecheck` passes.
- `npm run build` passes.

Commit.

### Phase 4 — Home page `/`

4.1 Port `index.html` to JSX 1:1, with the same markup structure, classes and texts.

- "Add to Contact" is a small client component. It copies "Medswell Distributor" to the clipboard, shows the
  same `alert` texts, then sets `location.href = "tel:+919904685222"`.
- The Catalogue button links to `/catlogue`. Keep `target="_blank"` as it is today, with
  `rel="noopener noreferrer"`.

4.2 Metadata:

- Title, in the absolute form so the template is not added:
  `MedsWell Distributors – Medical Supplies, Surkhai (Navsari)`.
- Description: `MedsWell Distributors, Surkhai, Chikhli, Navsari (Gujarat). Browse our catalogue of tablets,
  capsules, syrups, injections and more, and order on WhatsApp: +91 99046 85222.`
- Canonical `/`.
- Open Graph image: the banner, through the 1200×630 helper (Phase 6.3).

4.3 JSON-LD on `/`. Use only the facts in 3.6:

- `WholesaleStore`: name, url, image (banner), telephone `+91-99046-85222`, email, and a `PostalAddress`
  with streetAddress "766/9, J.S.D Complex, Near Bus Stand", addressLocality "Surkhai", addressRegion
  "Gujarat", postalCode "396560", addressCountry "IN".
- `WebSite`: name and url.

**CHECK:**

- Take screenshots of old and new at 375×812 and 1280×800 with Chrome headless:

  ```bash
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new \
    --window-size=375,812 --screenshot=docs/perf/screens/home-new-375.png <url>
  ```

  The old one is `https://medswelldistributors.in/`, the new one runs on `npx next dev` / port 3300.
- Look at both pairs with your image reader. Layout, colours and texts must match.

Commit.

### Phase 5 — Catalogue: listing, infinite scroll, search, categories, pagination, cart

5.1 **The server part.** One component, `CataloguePage({ category, page })`, renders every listing route:

- The data is `byCategory(category)`, or `all()` for the main page. `PAGE_SIZE = 24`.
- **The h1 is unique per page:**
  - `/catlogue`: "MedsWell Product Catalog" (as today)
  - a category page: "`<Label>` — MedsWell Product Catalog"
  - a page n > 1: add " — Page n"
- The header, the search box (a client island), and the pills as `<Link>`s: All → `/catlogue`, the others →
  `/catlogue/<key>`. The active pill comes from the route, not from client state.
- The ±5% note.
- **The 24 cards of this page as real HTML** (`<article>`). The card title is
  `<Link prefetch={false} href="/products/<slug>">`. The image still opens the quick-view dialog. Give the
  checkbox `aria-label="Select <name>"`.
- **A server-rendered pagination nav** (`<nav aria-label="Catalogue pages">`): Prev, a compact list of page
  numbers, Next. All are real links. It stays visible under the list, which is its footer once everything
  has loaded.
- `generateStaticParams`: the 7 category keys; `n = 2…pageCount` for all products and for each category.
- Metadata per page:
  - a unique title, and a description with the product count and the category name
  - a self-referencing canonical
  - an empty category gets `robots: { index: false }`

5.2 **The client part.** `CatalogueClient` is hydrated on top of the server cards.

1. After mount, `fetch("/data/catalogue.json", { cache: "no-cache" })`. Then apply freshness, which is a
   stub until Phase 7.
2. The state is `query` (synced to `?q=` with `history.replaceState`) plus the route's category. Read the
   initial `?q=` with `useSearchParams` inside `<Suspense>`. Static export needs that.
3. **Empty query:** show the list from this page's offset, and append chunks of 24 when a sentinel enters
   the viewport (`IntersectionObserver`, `rootMargin: "800px 0px"`). Also render a visible **"Load more"**
   button for keyboards and for browsers without IntersectionObserver.
4. **Non-empty query:** search the **whole** category list (D6), not just this page. Start from chunk 1.
5. Use `useDeferredValue` for the query and debounce the input by 150 ms.
6. **No flicker:** the client's first 24 cards are the server's 24, with the same keys and the same order.
   React must reconcile them, not replace them.
7. A live region (`aria-live="polite"`) says "Showing X of Y products".
8. The empty state appears when there are 0 results. A load error shows the old Retry message.
9. **Restore the position after Back.** When a product link is clicked, store
   `{ url, count, scrollY, at }` in `sessionStorage`. On mount, if the stored `url` equals the current URL
   and it is younger than 30 minutes, render `count` items, `scrollTo(scrollY)` in
   `requestAnimationFrame`, then clear the entry.
10. Give each card `content-visibility: auto; contain-intrinsic-size: auto 380px;`.

5.3 **Cart and order** (D13). `lib/cart.ts` holds pure functions plus a `CartProvider` context:

- Store `{ v: 1, items: [{ id, name, unit, quantity }] }` under `medswell-cart-v1`. Wrap every access in
  try/catch. Keep tabs in sync with the `storage` event.
- The array keeps the order in which items were ticked. Changing the quantity or unit never reorders it.
- `buildOrderMessage(items)` must produce **exactly** the old loop's output (3.3).
  `whatsappUrl(msg) = "https://wa.me/919904685222?text=" + encodeURIComponent(msg)`.
- **UI parity:**
  - The checkbox shows the quantity selector. The unit `<select>` options come from `unitOfSale`, and the
    quantity is `max(1, parseInt(value || 1))`.
  - The floating button shows the count.
  - The order dialog lists `<name> <qty> <unit>(s)`.
  - "Submit via WhatsApp" calls `window.open(url, "_blank")`.
  - Add the **"Clear order"** button (D13) next to Close.

5.4 **The golden test,** in `check-golden.ts`. Copy the old loop verbatim from `legacy/product.js` into the
test. Build the same carts in the old `Map` and in the new cart, and compare the strings and the full URLs.
Cases:

- one item
- three items in tick order
- a unit with a space (`10 Tablets`)
- a name with `( ) & % +`, such as `Hydrogen Peroxide Solution (400ml)`
- the two `Venolok` products, as two separate lines

**CHECK:**

- `npm run build` passes.
- `grep -c "<article" out/catlogue.html` prints `24`.
- `out/catlogue/page/2.html`, the last page, and `out/catlogue/tablet.html` all exist.
- Every listing HTML file has exactly one `<h1`.
- `npm run golden` prints `message: OK`.

Commit.

### Phase 6 — Product, company and fallback pages

6.1 Write `/products/[slug]`, with `generateStaticParams` over every product and `dynamicParams = false`.
`components/product/ProductDetail.tsx` takes a `Product` prop and has **no server-only imports**, so the
fallback page can reuse it. It shows:

- Breadcrumbs: Home › Catalogue › `<Category label>` › `<Name>`.
- An h1 with the name and the Popular badge when popular.
- The image (`priority`, `sizes="(max-width: 768px) 100vw, 480px"`). Clicking it opens a larger view.
- A facts table:
  - Content, Form, Strength/Vol
  - Company, as a link to `/companies/<companySlug>`
  - Unit (`unitName`) and "Sold as" (the `unitOfSale` options)
- MRP struck through, "Your Rate", and the ±5% note.
- The order control from the card (checkbox → quantity + unit), sharing the same cart.
- **"Order this on WhatsApp":** `buildOrderMessage([{ name, quantity: 1, unit: firstUnit }])`.
- **"Share":** `navigator.share` when it exists, otherwise `https://wa.me/?text=<name> <absolute URL>`.
- **Related products:** up to 8 from the same company, then up to 8 with the same content, excluding this
  product. Show them as small cards with real links.
- "← Back to catalogue", which goes to the category page.

6.2 Metadata (`lib/seo.ts`):

- **Title:** `` `${name}${mg && !name.toLowerCase().includes(mg.toLowerCase()) ? " " + mg : ""} – ${companyName}` ``.
  The template adds "| MedsWell Distributors".
- **Description**, at most 160 characters, cut at a word:
  `` `${name} (${content}) ${form} by ${companyName}.` `` Add ` MRP ₹${mrp}.` when mrp is set. End with
  ` Order from MedsWell Distributors, Navsari, on WhatsApp.`
- A canonical `/products/<slug>`.
- **Open Graph:** title, description, url, and an image `ogImage(imageUrl)` (1200×630, see 6.3) with alt
  text. Twitter `summary_large_image`.

6.3 Write `lib/cloudinary.ts` with `ogImage(url)`, which inserts `f_jpg,q_auto,w_1200,h_630,c_pad,b_white`
after `/upload/`. WhatsApp and Facebook previews want JPEG. With no image, use the banner with `b_black`.

6.4 JSON-LD on each product page:

```text
Product:
  name, image: [ the w_400 and w_800 URLs ], description (the meta description), sku: id,
  brand: { "@type": "Brand", name: companyName }, category: the category label
  offers: only when SCHEMA_INCLUDE_PRICE and rate != null (D11):
    { "@type": "Offer", price: rate, priceCurrency: "INR", url: <canonical>,
      seller: { "@type": "Organization", name: "MedsWell Distributors" } }

BreadcrumbList: the same four steps as the visible breadcrumbs
```

6.5 Write `/companies` (an A–Z list of company links with product counts) and `/companies/[slug]`:

- an h1 "`<Company>` products", a description, breadcrumbs, the company's product cards, and a BreadcrumbList
- `robots: { index: false }` when the company has 1 product (D14)

6.6 Write `/product-fallback`, a **client-only** page with `robots: { index: false }`.

- Put `data-fallback-shell` on its root element. Phase 12's checker looks for it.
- On mount: take the slug from `location.pathname`, load the catalogue store (file + freshness), and find
  the product by slug.
  - **Found:** render `ProductDetail` and set `document.title`.
  - **Not found:** show "Product not found", a link to `/catlogue?q=<the slug's words joined by spaces>`,
    and a link to `/catlogue`.

6.7 Write `app/not-found.tsx` (exported as `out/404.html`):

- `noindex`
- the text "Page not found"
- a search box that sends you to `/catlogue?q=…`
- links to Home and Catalogue

**CHECK:**

- `ls out/products/*.html | wc -l` equals the product count.
- `out/products/venolok.html` and the suffixed file both exist.
- `ls out/companies/*.html | wc -l` equals the company count.
- `out/product-fallback.html` contains `data-fallback-shell` and `noindex`.

Commit.

### Phase 7 — Freshness, PDF and the emulator

7.1 **Set up the emulator** (local tests only).

`firebase.json`:

```json
{
  "firestore": { "rules": "firestore.rules" },
  "emulators": { "firestore": { "port": 8085 }, "auth": { "port": 9099 }, "ui": { "enabled": false }, "singleProjectMode": true }
}
```

`firestore.rules`. This is the **recommended production rules**, tested here on the emulator only. Section 10
asks the owner to apply them with the real admin email.

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAdmin() {
      return request.auth != null && request.auth.token.email in ['admin@test.local'];
    }
    match /catlogue/{id}     { allow read: if true; allow write: if isAdmin(); }
    match /meta/catalogue    { allow read: if true; allow write: if isAdmin(); }
    match /{document=**}     { allow read, write: if false; }
  }
}
```

7.2 Write `scripts/seed-emulator.ts`:

1. Assert that the write base is `http://127.0.0.1:8085/...demo-medswell...`, and refuse anything else.
2. Read the **live** list over REST. This is read-only.
3. Write every document into the emulator with the same document id and the same field types, keeping
   `createdAt` and `updatedAt`. Send the header `Authorization: Bearer owner`, which bypasses the emulator's
   rules.
4. Create the user `admin@test.local` / `test-pass-123` at
   `http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo`.

Run it with:

```bash
npm run emulators   # in the background, with JAVA_HOME set
npm run seed:emulator
```

7.3 **Write `lib/catalogue/freshness.ts`** exactly as 5.5 says. Add one store hook, `useCatalogue()`, and use
it in the catalogue client, the product page's client part, the fallback page and the PDF button.

- On a product page: if the product changed, show the fresh name and prices. If it was deleted, show a
  banner ("This product is no longer in the catalogue") and disable the order controls.

7.4 **The freshness golden cases,** in `check-golden.ts`. Write `merge(snapshot, meta, deltas)` as a pure
function and test it with fixtures:

- (a) `meta` 404 → the deltas are applied
- (b) `version <= T` → no queries are made
- (c) an updated rate → the product is replaced in place
- (d) a new product → added, with its slug and display position
- (e) a `deletedIds` entry → removed
- (f) a network error → the snapshot is unchanged
- (g) a new product named like an existing one → it gets the id suffix, and the old product keeps its slug

7.5 **PDF.** Write `lib/pdf.ts` with
`downloadCataloguePdf(products: Product[])`.

- It does `const [{ jsPDF }, { autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")])`
  and then `autoTable(doc, options)`. That is the v5 API, instead of the old `doc.autoTable`.
- Port everything listed in 3.3 exactly. Load the images from `/assets/Card.jpg` (correct case) and
  `/assets/Medswell_Site_QR.png`.
- Use the **fresh store's full list** in display order. Today the PDF ignores filter and search, and so
  does the new one.
- Keep the button's spinner text and the old `alert` messages.
- If a jsPDF 4 / autotable 5 difference changes the output and you cannot fix it, **STOP** and report.
  Don't downgrade silently.

**CHECK:**

- `npm run golden` prints `freshness: OK` for all 7 cases.
- Start the emulator and seed it. Run `npm run build:emulator`.
- Write the two nginx files from Phase 12 now, exactly as they are (12.1 and 12.2). Then serve `out/` on
  port 3397 with the stock nginx image and the files mounted, which is how the probe ran:

  ```bash
  docker rm -f cat-emu 2>/dev/null
  docker run -d --name cat-emu -p 3397:8080 -e PORT=8080 \
    -v "$PWD/out:/usr/share/nginx/html:ro" \
    -v "$PWD/nginx/default.conf.template:/etc/nginx/templates/default.conf.template:ro" \
    -v "$PWD/nginx/common-headers.conf:/etc/nginx/snippets/common-headers.conf:ro" \
    nginx:1.27-alpine
  ```

- Run the emulator smoke scenario S10 (Phase 13) against it.
- Rebuild without the emulator afterwards (`npm run build`), so a later step never picks up an emulator
  `out/` by mistake.

Commit.

### Phase 8 — Admin pages

8.1 Write `lib/firebase/client.ts`. Only `app/login` and `app/admin/**` may import it, which keeps the
Firebase SDK out of the public bundles.

- In emulator mode, call `connectAuthEmulator(auth, "http://127.0.0.1:9099")` and
  `connectFirestoreEmulator(db, "127.0.0.1", 8085)`, and throw unless the project id starts with `demo-`.
- In `next dev`, the admin navbar shows a small badge with the target: **EMULATOR** in green or **LIVE** in
  red.

8.2 Write `app/admin/layout.tsx`:

- `metadata.robots = { index: false, follow: false }`
- a client guard: `onAuthStateChanged`. Until the auth state is known, render a spinner and **no** admin
  content. When signed out, `router.replace("/login")` (D9).
- the AdminNavbar: links to `/`, `/catlogue`, `/admin/add-product`, `/admin/update-product` and
  `/admin/help`, plus Logout. Logout calls `signOut` and then goes to `/login`.

8.3 Write `/login`. Port the UI, validation and error texts (3.3). On success, go to `/admin/add-product`.
If the visitor is already signed in, go there straight away.

8.4 Write `/admin/add-product`. Port the textarea, Paste, Clear, the live preview with the counter,
`parse-bulk.ts` (exact port), `validation.ts` (exact port), the sequential writes through
`firebase/products.ts` (3.4 shape), the results dialog with its header colours, and the 3-second alert.
After the run, call `bumpCatalogueVersion()` once if anything was added.

8.5 Write `/admin/update-product`. Port the load-all (SDK `getDocs`), the search, select, form, the
existence check, `updateDoc` with `updatedAt`, delete with `confirm`, and every toast text.

- After a save: `bumpCatalogueVersion()`.
- After a delete: `bumpCatalogueVersion({ deletedId })`.
- Show this hint after a successful write: "Saved. Visitors see it now. Google sees it after the next site
  build."

8.6 Write `/admin/help`. Port the content and change the old file names in its text (`addProduct.html` and
the rest) to the new paths.

8.7 Parser golden, in `check-golden.ts`. Copy the old `parseBulkProducts` and run old and new over 4
fixtures:

- the README example (2 products)
- a block with 8 lines, which is skipped
- `-` as mrp
- CRLF line endings plus extra blank lines

The results must be deep-equal.

**CHECK** (emulator only): smoke scenarios S11 (Phase 13) pass. Afterwards, read the emulator documents over
REST:

- A new doc has **exactly** the 3.4 add fields, and no `isPopular`.
- An updated doc has `updatedAt`.
- A deleted id appears in `meta/catalogue.deletedIds`.
- A write sent without a token gets **403**, which proves the rules work.

Commit.

### Phase 9 — SEO pass

9.1 `app/sitemap.ts` (`dynamic = "force-static"`) lists:

- `/` and `/catlogue`
- the non-empty category pages, and all `/catlogue/.../page/n` pages
- every product page, with `lastModified = updatedAt ?? createdAt`
- `/companies` and every company with at least 2 products

It leaves out: admin pages, `/login`, the fallback page, the 404 page, and empty categories.

9.2 `app/robots.ts`:

```text
User-agent: *
Allow: /
Disallow: /admin/
Disallow: /login
Disallow: /product-fallback
Sitemap: https://medswelldistributors.in/sitemap.xml
```

These pages also carry `noindex` in their meta tags.

9.3 Every **indexable** page must have:

- exactly one `<h1>`
- a `<title>` of 20–70 characters, unique across the site
- a meta description of 50–160 characters
- an absolute canonical on `https://medswelldistributors.in` that equals the page's own path
- `og:title`, `og:description`, `og:url`, `og:image` and `twitter:card`
- non-empty `alt` on every `<img>`
- JSON-LD that parses

9.4 Write `scripts/check-seo.mjs`. It scans `out/**/*.html`, skipping `_next`, `404`, `_not-found`,
`product-fallback`, `login` and `admin/`.

- It asserts every rule in 9.3.
- It checks that every indexable page is in `sitemap.xml`, and that every sitemap URL has a page.
- It prints a summary (pages, failures by rule) and exits 1 on any failure.
- Prove that it can fail: blank one description in a copy of `out/`, run it, and see it fail.

**CHECK:**

- `npm run build && npm run check:seo` prints OK.
- Paste the HTML of 2 product pages into your report notes. The owner will run them through Google's Rich
  Results Test (section 10).

Commit.

### Phase 10 — Performance pass

10.1 Make sure of these:

- **No Firebase SDK in the public pages.** Take the `<script src="/_next/static/...">` list from
  `out/catlogue.html` and `out/products/<any>.html`, then grep those files for `FirebaseError` and
  `@firebase/`. Expect **0** matches.
- **jsPDF loads only on click.** The same grep for `jsPDF` in the initial scripts gives 0.
- Only the first 4 cards on page 1 are preloaded. In Next 16.4.6, `priority` writes a
  `<link rel="preload" as="image">` and drops `loading="lazy"`; it does not add `fetchpriority="high"`
  (seen in the probe). So `grep -o '<link rel="preload" as="image"' out/catlogue.html | wc -l` prints `4`,
  and the same count is `0` on `out/catlogue/page/2.html`.
- Product links have `prefetch={false}`.

10.2 Run `npm run build` (live data, not the emulator). Serve `out/` on port 3398 with the same
mounted-nginx command as the Phase 7 CHECK: use container name `cat-perf` and `-p 3398:8080`. The image
from Phase 11 doesn't exist yet. Then run Lighthouse (mobile) on `/`, `/catlogue` and one product page,
and stop `cat-perf` afterwards. **Budgets:**

| Metric | Budget |
|---|---|
| Performance | ≥ 90 on all three |
| LCP | ≤ 2.5 s |
| CLS | ≤ 0.05 |
| TBT | ≤ 200 ms |
| `/catlogue` first-load transfer | ≤ 600 KB |
| Requests on `/catlogue` | ≤ 60 |
| Accessibility | ≥ 95 |

Locally, the SEO score may lose points for the cross-host canonical. Judge SEO with `check:seo` instead.

10.3 Work out "**scroll the whole catalogue**": the sum of the 24-card chunks' image bytes at the widths
actually requested. Sample 20 images and multiply. Today's equivalent is about 664 × the sampled average
PNG size. Both numbers go into the report.

**CHECK:** every budget is met. If one is missed, fix it. If it still misses after two tries, **STOP**
and report the trace.

Commit.

### Phase 11 — Docker image

The image copies `nginx/default.conf.template` and `nginx/common-headers.conf`. You already wrote both in
the Phase 7 CHECK, exactly as 12.1 and 12.2 show them.

11.1 `Dockerfile`:

```dockerfile
# ---------- Stage 1: fetch live data and build static files ----------
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Railway passes a service variable into a Docker build only when it is declared as ARG.
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_FIREBASE_API_KEY
ARG NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
ARG NEXT_PUBLIC_FIREBASE_PROJECT_ID
ARG NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
ARG NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
ARG NEXT_PUBLIC_FIREBASE_APP_ID
ENV NEXT_TELEMETRY_DISABLED=1
RUN test -n "$NEXT_PUBLIC_SITE_URL" && test -n "$NEXT_PUBLIC_FIREBASE_API_KEY" && test -n "$NEXT_PUBLIC_FIREBASE_PROJECT_ID" \
    || (echo "Missing NEXT_PUBLIC_* build variables" && exit 1)
# prebuild fetches the live catalogue first. If Firestore fails, the build fails and Railway keeps the old deploy.
RUN npm run build

# ---------- Stage 2: serve the files ----------
FROM nginx:1.27-alpine
ENV PORT=8080
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY nginx/common-headers.conf /etc/nginx/snippets/common-headers.conf
COPY --from=build /app/out /usr/share/nginx/html
```

11.2 `.dockerignore`:

```text
node_modules
.next
out
.git
.env*
legacy
docs
ignr
tests
playwright-report
test-results
public/data
*.md
```

If `npm ci` fails because the lock file is out of sync, **STOP** and report. Don't regenerate the lock file.

**CHECK:**

```bash
set -a; . ./.env.local; set +a
docker build \
  --build-arg NEXT_PUBLIC_SITE_URL --build-arg NEXT_PUBLIC_FIREBASE_API_KEY --build-arg NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN \
  --build-arg NEXT_PUBLIC_FIREBASE_PROJECT_ID --build-arg NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET \
  --build-arg NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID --build-arg NEXT_PUBLIC_FIREBASE_APP_ID \
  -t medswell-catalogue:01 .
docker images medswell-catalogue:01 --format '{{.Size}}'
```

- The image should be roughly 60–90 MB.
- The build log shows the fetch line with the host `firestore.googleapis.com` and the live count.

Commit.

### Phase 12 — nginx config and the no-404 guard (tested code)

12.1 `nginx/common-headers.conf`:

```nginx
# Included in every location. nginx drops a server-level add_header as soon as a location has its own,
# so the shared headers live here. An empty $robots_tag means "no header" (the real domain).
add_header X-Robots-Tag $robots_tag always;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header X-Frame-Options "SAMEORIGIN" always;
```

12.2 `nginx/default.conf.template`. Use it **as is**. It passed every check in the probe.

```nginx
# Filled in at container start by the official nginx image (envsubst). Railway sets PORT.
# Only the real domain may be indexed. Railway's *.up.railway.app address gets "noindex".
map $host $robots_tag {
  default                   "noindex, nofollow";
  medswelldistributors.in   "";
}

server {
  listen ${PORT};
  root /usr/share/nginx/html;

  # Relative Location headers. Without this nginx writes its internal port into redirects.
  absolute_redirect off;

  gzip on;
  gzip_types text/css application/javascript application/json image/svg+xml text/plain application/xml text/xml;
  gzip_min_length 1024;

  # One host: www → apex.
  if ($host = www.medswelldistributors.in) { return 301 https://medswelldistributors.in$request_uri; }

  # One URL per page: "/catlogue/" → "/catlogue". Export folders hold RSC data and have no index file,
  # so "/x/" would otherwise answer 403.
  rewrite ^/(.+)/$ /$1 permanent;

  # Old Netlify URLs (".html" and Netlify's extension-less "pretty URLs").
  location = /index.html          { return 301 /; }
  location = /index               { return 301 /; }
  location = /catlogue.html       { return 301 /catlogue; }
  location = /catalogue           { return 301 /catlogue; }
  location = /login.html          { return 301 /login; }
  location = /addProduct.html     { return 301 /admin/add-product; }
  location = /addProduct          { return 301 /admin/add-product; }
  location = /updateProduct.html  { return 301 /admin/update-product; }
  location = /updateProduct       { return 301 /admin/update-product; }
  location = /help.html           { return 301 /admin/help; }
  location = /help                { return 301 /admin/help; }
  location = /landingPage.html    { return 301 /; }
  location = /landingpage         { return 301 /; }
  # Netlify ignored letter case; nginx does not. The old PDF code asked for "card.jpg".
  location = /assets/card.jpg     { return 301 /assets/Card.jpg; }

  # Home: serve the file directly. Going through the index directive would re-enter
  # "location = /index.html" above and loop.
  location = / {
    include /etc/nginx/snippets/common-headers.conf;
    add_header Cache-Control "no-cache";
    try_files /index.html =404;
  }

  # Hashed build files never change under the same name.
  location ^~ /_next/static/ {
    include /etc/nginx/snippets/common-headers.conf;
    add_header Cache-Control "public, max-age=31536000, immutable";
    try_files $uri =404;
  }

  # Product data: always revalidate (ETag → cheap 304 when unchanged).
  location ^~ /data/ {
    include /etc/nginx/snippets/common-headers.conf;
    add_header Cache-Control "no-cache";
    try_files $uri =404;
  }

  # Logo, QR code, the old PDF: rarely change, names are not hashed.
  location ^~ /assets/ {
    include /etc/nginx/snippets/common-headers.conf;
    add_header Cache-Control "public, max-age=604800";
    try_files $uri =404;
  }

  # A product added after the last build has no HTML file yet. Answer 404 (so search engines wait for
  # the next build), but with the fallback page, which finds the product in fresh data and shows it.
  location ^~ /products/ {
    include /etc/nginx/snippets/common-headers.conf;
    add_header Cache-Control "no-cache";
    try_files $uri $uri.html =404;
    error_page 404 /product-fallback.html;
  }

  location / {
    include /etc/nginx/snippets/common-headers.conf;
    add_header Cache-Control "no-cache";
    try_files $uri $uri.html =404;
  }

  error_page 404 /404.html;
}
```

12.3 `scripts/check-routes.mjs`. Use it **as is**. It was tested on the probe: it passed, it caught a deleted
page through the sitemap, and it caught a wrong slug link.

```js
#!/usr/bin/env node
// No-404 guard for the static catalogue.
// Part A (static): every internal link in out/**/*.html must point at a page, a public file, or a known redirect.
// Part B (HTTP, through nginx): every page answers 200, every old URL answers its redirect, headers are right.
// Usage: node scripts/check-routes.mjs [baseUrl=http://localhost:3398] [outDir=out]
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';

const BASE = process.argv[2] || 'http://localhost:3398';
const OUT = process.argv[3] || 'out';
const HOST = 'medswelldistributors.in';
const failures = [];
const fail = (msg) => failures.push(msg);

// ---------- Part A: static ----------
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}
const files = walk(OUT).map((f) => '/' + path.relative(OUT, f).split(path.sep).join('/'));
const fileSet = new Set(files);
const NOT_PAGES = new Set(['/404.html', '/_not-found.html', '/product-fallback.html']);
const pagePaths = files
  .filter((f) => f.endsWith('.html') && !f.startsWith('/_next/') && !NOT_PAGES.has(f))
  .map((f) => (f === '/index.html' ? '/' : f.slice(0, -'.html'.length)));
const pageSet = new Set(pagePaths);

// Old URLs and their new homes (section 5.6). Part B checks each one over HTTP.
const REDIRECTS = {
  '/index.html': '/', '/index': '/', '/catlogue.html': '/catlogue', '/catalogue': '/catlogue',
  '/login.html': '/login', '/addProduct.html': '/admin/add-product', '/addProduct': '/admin/add-product',
  '/updateProduct.html': '/admin/update-product', '/updateProduct': '/admin/update-product',
  '/help.html': '/admin/help', '/help': '/admin/help', '/landingPage.html': '/', '/landingpage': '/',
  '/assets/card.jpg': '/assets/Card.jpg', '/catlogue/': '/catlogue',
};

let linkCount = 0;
for (const page of files.filter((f) => f.endsWith('.html') && !f.startsWith('/_next/'))) {
  const html = fs.readFileSync(path.join(OUT, page), 'utf8');
  for (const m of html.matchAll(/\shref="([^"]+)"/g)) {
    const raw = m[1].replace(/&amp;/g, '&');
    if (!raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/_next/')) continue;
    const p = decodeURI(raw.split('#')[0].split('?')[0]) || '/';
    linkCount++;
    if (pageSet.has(p) || fileSet.has(p) || p in REDIRECTS) continue;
    fail(`[static] ${page} links to ${raw}: no page, file or redirect`);
  }
}

// ---------- Part B: HTTP ----------
// node:http, not fetch: fetch silently drops a custom Host header, and the host rules need one.
function req(url, host = HOST) {
  return new Promise((resolve, reject) => {
    const r = http.get(BASE + url, { headers: { host } }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (c) => (body += c));
      res.on('end', () => resolve({
        status: res.statusCode,
        location: res.headers.location || '',
        headers: { get: (k) => res.headers[k.toLowerCase()] ?? null },
        body,
      }));
    });
    r.on('error', reject);
  });
}
async function pool(items, n, fn) {
  const queue = [...items];
  await Promise.all(Array.from({ length: n }, async () => { while (queue.length) await fn(queue.shift()); }));
}

await pool(pagePaths, 16, async (p) => {
  const r = await req(encodeURI(p));
  if (r.status !== 200) fail(`[http] ${p} → ${r.status} (expected 200)`);
});
for (const [from, to] of Object.entries(REDIRECTS)) {
  const r = await req(from);
  if (r.status !== 301 || r.location !== to) fail(`[http] ${from} → ${r.status} ${r.location} (expected 301 ${to})`);
}

// Sitemap: every URL is a real page on the real domain.
const sm = await req('/sitemap.xml');
const smUrls = [...sm.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (sm.status !== 200 || smUrls.length === 0) fail(`[http] /sitemap.xml → ${sm.status}, ${smUrls.length} URLs`);
for (const u of smUrls) {
  const url = new URL(u);
  if (url.host !== HOST || url.protocol !== 'https:') fail(`[sitemap] ${u} is not on https://${HOST}`);
  if (!pageSet.has(decodeURI(url.pathname))) fail(`[sitemap] ${u} has no page`);
}

// Products added after the build: 404 status, fallback shell body.
const fb = await req('/products/zz-not-built-yet');
if (fb.status !== 404 || !fb.body.includes('data-fallback-shell')) fail(`[http] unknown product → ${fb.status}, fallback shell ${fb.body.includes('data-fallback-shell') ? 'present' : 'missing'}`);
const nf = await req('/no-such-page');
if (nf.status !== 404) fail(`[http] /no-such-page → ${nf.status} (expected 404)`);

// Host rules and headers.
const www = await req('/catlogue', 'www.medswelldistributors.in');
if (www.status !== 301 || www.location !== 'https://medswelldistributors.in/catlogue') fail(`[http] www → ${www.status} ${www.location}`);
const prod = await req('/catlogue');
if (prod.headers.get('x-robots-tag')) fail('[header] real domain must not send X-Robots-Tag');
if (prod.headers.get('x-content-type-options') !== 'nosniff') fail('[header] nosniff missing');
const preview = await req('/catlogue', 'catalogue-production.up.railway.app');
if (!/noindex/.test(preview.headers.get('x-robots-tag') || '')) fail('[header] railway.app host must send X-Robots-Tag: noindex');
const html = prod.body;
const js = html.match(/\/_next\/static\/[^"]+\.js/);
if (js) {
  const r = await req(js[0]);
  if (!/immutable/.test(r.headers.get('cache-control') || '')) fail('[header] /_next/static must be immutable');
} else fail('[static] no /_next/static script found in /catlogue');
const data = await req('/data/catalogue.json');
if (data.status !== 200 || data.headers.get('cache-control') !== 'no-cache') fail(`[header] /data/catalogue.json → ${data.status} ${data.headers.get('cache-control')}`);

console.log(`pages: ${pagePaths.length}  internal links: ${linkCount}  redirects: ${Object.keys(REDIRECTS).length}  sitemap URLs: ${smUrls.length}`);
if (failures.length) {
  console.log(`FAIL (${failures.length})`);
  for (const f of failures.slice(0, 50)) console.log('  ' + f);
  process.exit(1);
}
console.log('OK: no 404 for any page, link, sitemap URL or old URL');
```

**CHECK:**

```bash
docker rm -f cat01 2>/dev/null; docker run -d --name cat01 -p 3398:8080 medswell-catalogue:01
# Check the files that are INSIDE the image. The image fetched its own data during docker build,
# so the product list can differ from your local out/ by now.
rm -rf out-image && docker cp cat01:/usr/share/nginx/html ./out-image
npm run check:routes -- http://localhost:3398 out-image    # must print OK
docker stats --no-stream --format '{{.MemUsage}}' cat01     # expect ~10–15 MiB
```

Add `out-image/` to `.gitignore`.

Then prove the guard can fail:

- Copy `out-image/` to `out-broken/` and change one product link in it to a wrong slug.
- Serve `out-broken/` on port 3396 with the mounted-nginx command from the Phase 7 CHECK.
- `npm run check:routes -- http://localhost:3396 out-broken` must **fail** and name that link.
- Delete `out-broken/` and stop that container.

Commit.

### Phase 13 — Smoke scenarios, then side by side with the user

13.1 `playwright.config.ts`: `use: { channel: "chrome", baseURL: process.env.BASE_URL ?? "http://localhost:3398" }`,
`workers: 1`. Write each scenario as a short, readable test in `tests/smoke/`.

| # | Scenario | Run against |
|---|---|---|
| S1 | `/catlogue`: 24 cards before scrolling. Scroll to the end → the card count equals the product count in `/data/catalogue.json` | container 3398 |
| S2 | Search "para": every visible card has "para" in its name, content or company. Clearing restores the list. `?q=para` survives a reload | 3398 |
| S3 | Click the Tablet pill → URL `/catlogue/tablet`, and every card's form maps to tablet | 3398 |
| S4 | Tick 2 products, set quantity 3 and change the second one's unit. Reload: both still ticked. The order dialog shows 2 lines. Submit → the popup URL equals the golden URL for that cart. "Clear order" empties the cart | 3398 |
| S5 | Click a card title → `/products/<slug>`, one h1, JSON-LD parses. "Add to order" → the badge goes up by 1 | 3398 |
| S6 | Scroll until 72 cards show, open a product, go Back → at least 72 cards, and the scroll position is within 200 px | 3398 |
| S7 | Download the PDF → a download event, name `MedsWell_Catalogue_<today>.pdf`, size > 30 KB. Open it with your file reader and compare page 1 with a PDF downloaded from the live site the same way: header, columns, popular rows | 3398 + live |
| S8 | Load `/catlogue` and a product page: **no** request to `gstatic.com/firebasejs`, no Firestore `Listen` channel, and at most 3 requests to `firestore.googleapis.com` | 3398 |
| S9 | `/products/zz-not-built-yet` → "Product not found" and a working "search" link | 3398 |
| S10 | **Emulator build (3397):** (a) change a product's rate in the emulator → reload its page → the new rate shows. (b) Add a product → it appears in `/catlogue` search, and `/products/<its slug>` renders through the fallback. (c) Delete it → it is gone and a banner shows on its old page. (d) With no edits since the build, exactly **1** Firestore request per page load | emulator build 3397 |
| S11 | **Emulator, dev:emulator (3301):** a wrong password → "Invalid email or password." Right password → Add Product. Paste 2 products (1 valid, 1 with `not-a-url` as its image) → the results show 1 added and 1 failed with the URL reason. Update: change the rate → toast. Delete with confirm → toast. Logout → `/login`. Opening `/admin/update-product` signed out → `/login` | 3301 + emulator |

**CHECK:** `npm run test:smoke` is all green against both targets. Paste the summary into the report.

13.2 **Side by side with the user.** Start the container on `3398` and show this message:

> The new catalogue is running on your Mac, with **live data, read-only**.
>
> - New: http://localhost:3398 (on your phone, on the same Wi-Fi: http://`<Mac IP>`:3398)
> - Old: https://medswelldistributors.in
>
> **Don't test admin saves on 3398.** Its admin pages talk to the LIVE database. The admin flows were tested
> on the emulator (S11). Please tick each row and tell me any difference:

| # | Check | Old | New |
|---|---|---|---|
| 1 | Home looks the same on phone and laptop. Add to Contact, WhatsApp, Email and Catalogue all work | ☐ | ☐ |
| 2 | The catalogue looks the same: header, pills, ±5% note, cards, popular style | ☐ | ☐ |
| 3 | Scroll to the end: all products load (new: by infinite scroll) | ☐ | ☐ |
| 4 | Search and the pills give the same results (new: also matches the company name) | ☐ | ☐ |
| 5 | Tick products, change quantity and unit, Place Order → the WhatsApp text is the same | ☐ | ☐ |
| 6 | The quick view (click an image) shows the same details | ☐ | ☐ |
| 7 | The PDF looks the same (new: same order as the screen) | ☐ | ☐ |
| 8 | Open a product page: details, price, Order on WhatsApp, Share | — | ☐ |
| 9 | Open a company page from a product | — | ☐ |
| 10 | Speed feels the same or faster on your phone | ☐ | ☐ |

Wait for the user's answers. Fix any difference, rerun the affected CHECKs, and commit.

---

## 7. Test summary (what proves "nothing broke")

| Proof | Where |
|---|---|
| The order matches the old algorithm | Phase 2, `golden: order` |
| The WhatsApp message is byte-identical to the old loop | Phase 5, `golden: message` |
| Freshness merges correctly (7 cases) | Phase 7, `golden: freshness` |
| The parser is identical to the old one | Phase 8, `golden: parser` |
| Admin write shapes match 3.4, and the rules block anonymous writes | Phase 8 CHECK (emulator) |
| SEO rules hold on every indexable page, and the sitemap matches the pages | Phase 9, `check:seo` |
| No Firebase SDK and no jsPDF in the public first load | Phase 10.1 |
| The budgets are met | Phase 10.2 |
| No 404 for any page, link, sitemap URL or old URL, and the headers are right | Phase 12, `check:routes` |
| User flows | Phase 13, S1–S11 |
| Same look and behaviour as the live site | Phase 13.2, the user's ticks |

---

## 8. Files touched (expected)

- **New:** everything in 5.3 except `legacy/` and `docs/`. Plus `package.json`, `package-lock.json`,
  `next.config.ts`, `tsconfig.json`, `.env.example`, `playwright.config.ts` and `.gitignore`.
- **Moved:** the old site → `legacy/`. `assets/` → `public/assets/`. The big PDF → `public/`.
- **Removed from git:** `.DS_Store`.
- **Not touched:** `ignr/` and this brief.

---

## 9. Deploy steps for the user (after reviewing the branch)

1. **Review:** run `git log --stat main..feat/nextjs-catalogue`, then read the report.
2. **Push the branch to `origin` only** (`ParmarAayush/catalogue`). **Not `secondOrigin`.**

   ```bash
   git push -u origin feat/nextjs-catalogue
   ```

3. **Railway → the MedsWell project → New → GitHub repo** `ParmarAayush/catalogue`, branch
   `feat/nextjs-catalogue`. Name the service `catalogue`.
   - **Variables:** `NEXT_PUBLIC_SITE_URL=https://medswelldistributors.in` and the six
     `NEXT_PUBLIC_FIREBASE_*` values from `.env.local`.
   - The build log must say it **used the Dockerfile**, and it must print the fetch line with the live
     product count.
   - **Networking → Generate Domain** gives you a `*.up.railway.app` address. That address sends
     `noindex`, so Google ignores it.
4. **Test on the railway.app address:** the 13.2 table (rows 1–9), an old URL such as `/catlogue.html`
   (it should be a 301), and the admin login with your real account. Saves there **change live data**. If
   you test a save, add one product named `ZZ TEST – delete me`, then delete it.
5. **Watch it** with backend `learnings/railway-hosting-cost.md` 3.8 and 6.11: the Memory line should be
   flat at ~8–15 MB, about $0.003–0.005/day.
6. **Netlify keeps the domain.** Customers see no change until part 2, the domain move.
7. **Refreshing the HTML for Google after admin changes:**
   - Visitors already see changes through freshness, but the HTML and the sitemap update only on a build.
   - Railway → `catalogue` → Deployments → ⋮ → **Redeploy**. Then check that the Build Logs show a new
     fetch line with today's count.
   - If Redeploy reuses the old build and no fetch line appears, push an empty commit instead:

     ```bash
     git commit --allow-empty -m "refresh catalogue data" && git push
     ```

   - Do it once a week, and after any bulk add.
8. **Don't merge into `main`** while Netlify serves the domain from that repo. A Next.js project on `main`
   would change what Netlify publishes. Merge only during part 2, when Netlify is retired.

---

## 10. Owner checks (not code; the agent cannot do these)

| # | Check | Why |
|---|---|---|
| 1 | **Firestore rules** (Firebase console → Firestore → Rules). Public read is confirmed. Check **who may write**, then apply `firestore.rules` from this repo with the real admin email(s) in place of `admin@test.local` | If any signed-in user may write, anyone can create an account with the public API key and change prices |
| 2 | **Authentication → Settings → User actions:** turn off "Enable create (sign-up)" if only staff log in | Same risk as row 1 |
| 3 | The Firebase plan (Spark or Blaze) | On Spark, today's 664 reads per visit hit the 50K reads/day cap after ~75 visits. Past "Failed to load products" errors would be this |
| 4 | Which repo and branch Netlify deploys from | Needed for part 2, and for the "don't merge" rule |
| 5 | A square logo for the favicon and Google's results | None exists in the repo. Nothing was invented |
| 6 | Keep the price in structured data (D11)? | A business choice |
| 7 | After part 2: Google Search Console + Bing Webmaster Tools, a DNS TXT verification, submit `sitemap.xml`, and set the website link in Google Business Profile to `https://medswelldistributors.in/` | Indexing |
| 8 | Run 2 product pages through Google's Rich Results Test (Code tab: paste the HTML from the report) | Confirms Product + Breadcrumb |
| 9 | `firestore.rules` and the developer emails in the footer: decide on the email spelling difference (3.6) | Correctness |

---

## 11. Final report to the user

Fill in this template, then write the same content as `docs/prompt/01_REPORT.md`.

```markdown
## 01 — Next.js catalogue: report

**Branch:** feat/nextjs-catalogue (N local commits, not pushed)  **Next:** 16.4.6  **Products at build:** N

### Phases
| Phase | Result | Notes |
|---|---|---|
| 0 … 13 | ✅ / ❌ | |

### Before → after (Lighthouse mobile)
| Page | Perf | LCP | CLS | TBT | Bytes | Requests | A11y |
|---|---|---|---|---|---|---|---|
| / (live → new) | | | | | | | |
| /catlogue (live → new) | | | | | | | |
| product page (new) | — | | | | | | |

Scrolling the whole catalogue: today ≈ … MB of images → new ≈ … MB.
Firestore reads per catalogue visit: today 664 → new 1 (no edits since the build) / … (after edits).

### Checks
golden (order, message, freshness, parser): …  check:seo: …  check:routes: …  smoke S1–S11: …
Image size: … MB  nginx memory: … MiB

### Data notes for the owner
- Slugs with a suffix: …
- Forms that fall into "Other": … (fixing the data or the map is the owner's call)
- Products without an image: N
- Developer email spelling differs between pages: …

### Decisions applied (section 4) and any deviations
### Owner checks still open (section 10)
### Rich Results Test input (HTML of 2 product pages, attached as files under docs/perf/)
```

---

## 12. Out of scope (later)

- **Part 2: the domain move.** Cloudflare DNS, Railway custom domains (apex + `www`), and retiring Netlify.
- **Moving the catalogue data into the ERP backend** (a public catalog API). Only
  `lib/catalogue/firestore-rest.ts` and `normalize.ts` would change.
- **Moving the admin pages into the ERP frontend.**
- **An automatic rebuild after admin edits.** It needs a job that holds a token, such as a cron service or a
  CI workflow.
- **Serving the catalogue from the ERP frontend's nginx** (a second `server` block). That saves about
  $0.05/month.
- **Sorting** popular items first, then A–Z (D8).
- A Gujarati version (hreflang), a Content-Security-Policy header, offline/PWA support.

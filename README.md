# MedsWell catalogue (Next.js)

A static rebuild of the MedsWell Distributors website: home page, product catalogue, product and company
pages, and admin pages. Next.js 16 builds the whole site from the live Firestore catalogue into plain files
(`out/`), and nginx serves them.

> **The admin pages write to the live database** (`medswell-distributors`), locally too. Every save is real.

## 1. What you need

- Node.js 22
- Docker Desktop (only to run the production image locally)

## 2. First-time setup

```bash
git clone <repo-url> catlogue && cd catlogue
git checkout feat/nextjs-catalogue
cp .env.example .env.local      # then fill in NEXT_PUBLIC_FIREBASE_API_KEY
npm ci
```

`.env.local` holds the public Firebase web config, the site URL, and `NEXT_PUBLIC_DISTRIBUTOR_PASSWORD` (the catalogue password that unlocks distributor rates). It is git-ignored; never commit it.

## 3. Develop

```bash
npm run dev          # → http://localhost:3300 (fetches the catalogue once if public/data is missing)
npm run typecheck    # TypeScript check
npm run build        # fetch the live catalogue + static build into out/
npm run fetch-data   # refresh public/data/catalogue.json only
```

## 4. Run the production image (Docker)

The same image Railway builds: the static files behind nginx (old-URL redirects, 404 pages, caching).
One compose file with fixed names: project and container `medswell-catalogue`, image `medswell-catalogue:01`.
The first `up` creates the container, and every later `up` / `start` reuses it.

```bash
docker compose up -d --build     # first run, or after a code change → http://localhost:3398
docker compose up -d             # start again: same container, no rebuild
docker compose stop              # stop it, keep the container (docker compose start brings it back)
docker compose logs -f           # nginx logs
docker compose down              # remove the container (the image stays)
```

The build fetches the **live** catalogue. Fresh data without a code change:

```bash
docker compose build --no-cache catalogue && docker compose up -d
```

The local build reads `.env.local` from the project folder, so no `--build-arg` flags are needed.

## 5. Project layout

```text
app/          pages (home, /catlogue, /products/[slug], /companies/[slug], login, admin)
components/   UI components
lib/          catalogue data, sorting, search, cart, freshness, PDF, Firebase helpers
scripts/      fetch-catalogue.ts: reads Firestore before every build
styles/       site CSS
public/       images, icons, the products PDF
nginx/        nginx config used by the Docker image
Dockerfile    build (Node) → serve (nginx)
compose.yaml  local Docker run
```

## 6. Deploy (Railway)

Railway builds the `Dockerfile` with the `NEXT_PUBLIC_*` service variables (see `.env.example`) as build
args. The build fails if Firestore can't be read, so a bad fetch never replaces a working deploy.

- **Data refresh:** after a Redeploy, check that the build log shows a **new** `[fetch-catalogue]` line.
  If Docker reused the cached step, redeploy with the build cache turned off.
- **Old admin:** once the new admin pages have saved something, edits made through the old Netlify admin
  appear on this site only after the next rebuild.

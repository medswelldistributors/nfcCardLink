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
ARG NEXT_PUBLIC_DISTRIBUTOR_PASSWORD
ENV NEXT_TELEMETRY_DISABLED=1
# Locally, .env.local comes in through `COPY . .` (Railway has no such file and uses the ARGs above). It stays
# in this build stage only: the final image copies nothing but out/. All its values are NEXT_PUBLIC_*, which
# end up in the public JS anyway. No secret mount here: Railway's builder allows only cache mounts.
# The check reads the variables through printenv: BuildKit prints a RUN line with "$ARG" values filled in,
# which would put the API key into the build log.
# prebuild fetches the live catalogue first. If Firestore fails, the build fails and Railway keeps the old deploy.
RUN if [ -f .env.local ]; then set -a; . ./.env.local; set +a; fi; \
    for v in NEXT_PUBLIC_SITE_URL NEXT_PUBLIC_FIREBASE_API_KEY NEXT_PUBLIC_FIREBASE_PROJECT_ID; do \
      [ -n "$(printenv "$v")" ] || { echo "Missing NEXT_PUBLIC_* build variables ($v)"; exit 1; }; \
    done; \
    npm run build

# ---------- Stage 2: serve the files ----------
FROM nginx:1.27-alpine
ENV PORT=8080
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY nginx/common-headers.conf /etc/nginx/snippets/common-headers.conf
COPY --from=build /app/out /usr/share/nginx/html

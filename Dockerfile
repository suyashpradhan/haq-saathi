# syntax=docker/dockerfile:1.7
# Haq Saathi: single service, multi-stage, Node 22 LTS on Alpine.

ARG NODE_IMAGE=node:22-alpine

# 1. Dependencies (dev deps included, needed for the build).
FROM ${NODE_IMAGE} AS deps
WORKDIR /app
# better-sqlite3 ships prebuilt musl binaries; the toolchain is only a fallback
# if a prebuild is ever missing for this platform.
RUN apk add --no-cache libc6-compat python3 make g++
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# 2. Build the standalone Next.js server.
FROM ${NODE_IMAGE} AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# 3. Minimal runtime, non-root.
FROM ${NODE_IMAGE} AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    DATABASE_PATH=/data/haq.db

RUN apk add --no-cache libc6-compat \
 && addgroup -S -g 1001 haq \
 && adduser -S -u 1001 -G haq haq \
 && mkdir -p /data \
 && chown haq:haq /data

COPY --from=builder --chown=haq:haq /app/public ./public
COPY --from=builder --chown=haq:haq /app/.next/standalone ./
COPY --from=builder --chown=haq:haq /app/.next/static ./.next/static
# SQL migrations, applied on startup by src/db/client.ts.
COPY --from=builder --chown=haq:haq /app/drizzle ./drizzle
# Native module: copy it whole so its .node binary is always present,
# whatever output tracing decided, then prove it loads.
COPY --from=builder --chown=haq:haq /app/node_modules/better-sqlite3 ./node_modules/better-sqlite3
RUN node -e "const D=require('better-sqlite3'); const db=new D(':memory:'); db.prepare('select 1').get(); db.close(); console.log('better-sqlite3 ok')"

USER haq
VOLUME ["/data"]
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/api/health || exit 1

CMD ["node", "server.js"]

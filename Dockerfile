# syntax=docker/dockerfile:1.7
# Haq Saathi: one small service, Node 22 LTS on Alpine. No keys, no database.

ARG NODE_IMAGE=node:22-alpine

# 1. Dependencies (dev deps included, needed for the build).
FROM ${NODE_IMAGE} AS deps
WORKDIR /app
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
    HOSTNAME=0.0.0.0

RUN addgroup -S -g 1001 haq && adduser -S -u 1001 -G haq haq

COPY --from=builder --chown=haq:haq /app/public ./public
COPY --from=builder --chown=haq:haq /app/.next/standalone ./
COPY --from=builder --chown=haq:haq /app/.next/static ./.next/static

USER haq
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/api/health || exit 1

CMD ["node", "server.js"]

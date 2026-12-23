# syntax=docker/dockerfile:1

# Multi-stage build for a single ARM64 (or x86_64) VM.
# Native modules (@napi-rs/canvas, tesseract.js, pdfjs-dist) are installed for
# the build platform's glibc, so both linux/arm64 and linux/amd64 work.

FROM oven/bun:1-debian AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

FROM deps AS builder
WORKDIR /app
# Public origin baked into the build (canonical URLs, OG images, sitemap).
# Leave empty to fall back to the value in src/lib/seo.ts.
ARG NEXT_PUBLIC_SITE_URL=""
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL}
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
# DATABASE_URL is not needed at build time: every DB-backed page is dynamic.
RUN bun run build

# A clean, production-only dependency tree. Next's standalone output already
# traces most modules, but the OCR/PDF native and worker assets are loaded from
# node_modules at runtime, so ship the full production tree to be safe.
FROM oven/bun:1-debian AS prod-deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production

FROM node:22-bookworm-slim AS runner
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# Run as a non-root user with a writable OCR cache.
RUN groupadd --system --gid 1001 nodejs \
 && useradd --system --uid 1001 --gid nodejs --create-home nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=prod-deps --chown=nextjs:nodejs /app/node_modules ./node_modules
RUN mkdir -p /app/.cache && chown -R nextjs:nodejs /app/.cache

USER nextjs

EXPOSE 3000

# Readiness: verifies the external Neon database is reachable.
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# The standalone server binds to HOSTNAME/PORT above.
CMD ["node", "server.js"]

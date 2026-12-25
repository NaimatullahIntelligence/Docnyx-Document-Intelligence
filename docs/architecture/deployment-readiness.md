# Deployment readiness verification (Stage 4C — preparation only)

**Nothing was deployed and no migration was applied.** Oracle excluded.
Live activation remains Jan's explicit Stage 4 decision.

## Docker build

- No Docker CLI exists on this machine, so `docker build` itself could
  **not** be run here — recorded honestly rather than claimed.
- Static audit of the existing multi-stage `Dockerfile`:
  - deps/builder/prod-deps on `oven/bun:1-debian`, runner
    `node:22-bookworm-slim`, non-root `nextjs` user, writable OCR cache.
  - Standalone output + static assets + production `node_modules` copied;
    `DATABASE_URL` not needed at build time.
  - `HEALTHCHECK` probes `/api/health` (DB readiness) every 30s.
- Equivalent local proof: `next build` succeeds and produces the standalone
  server the Dockerfile copies (`.next/standalone/server.js`).

## Environment checklist

Required in production (from `.env.example`, now complete):

- `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_SITE_URL`
  (build-time), `DATABASE_URL` (pooled), `DATABASE_URL_UNPOOLED` (direct,
  migrations), `TRUST_PROXY=true` behind the reverse proxy.

Optional:

- AI provider (`AI_PROVIDER`, `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`,
  `AI_VISION_MODEL`) — tools work deterministically without it.
- Email (`RESEND_API_KEY`/`EMAIL_FROM` or webhook transport).
- Abuse controls (`RATE_LIMIT_*`, `AI_DAILY_BUDGET`), `OCR_CACHE_PATH`,
  `TRUSTED_ORIGINS`.

Billing (test-mode defaults, added to `.env.example` in 4C):

- `BILLING_MODE` unset/off = today's behavior; `test` = test adapter +
  enforcement; `live` deliberately behaves as off until Stage 4.
- `BILLING_STORE=db` only with `DATABASE_URL` for durable counters/events.
- `BILLING_WEBHOOK_SECRET`, `BILLING_PROVIDER_KEY` (live keys refused in
  test mode).

## Health / readiness

- `/api/health` verifies the database with `select 1`, returns 503 when
  down, `cache-control: no-store`, and now also reports `billingMode`
  (off/test) so an operator can confirm billing is inert at a glance.
- Dockerfile `HEALTHCHECK` already targets this endpoint.

## Still open before any deploy

1. Jan's decisions: production Neon project, domain, provider, prices.
2. Run `docker build` on a machine with Docker (ARM64 target included).
3. Migration-apply checklist (`migration-apply-checklist.md`) on Jan's
   explicit go-ahead only.
4. Browser/visual check including the billing page.

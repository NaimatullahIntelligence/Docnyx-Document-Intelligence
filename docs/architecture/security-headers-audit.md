# Security + Headers Audit (Stage 4T)

Date: 2026-12-25. Static audit; no live penetration test.

## Findings

- **Security headers were missing.** Added in `next.config.ts` for all
  routes: `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
  (`X-Frame-Options: SAMEORIGIN` was removed on 2026-12-25 because it
  blocked the cross-origin Ideavo preview iframe.)
- **CSP not added yet:** a strict Content-Security-Policy needs testing
  against the Ideavo preview iframe, fonts CDN, and OG image routes.
  Documented as a decision/testing item rather than risking breakage.
  HSTS belongs at the TLS terminator (Caddy) at deployment time.
- **Rate limiting present:** `src/lib/server/rate-limit.ts` wired into
  batch, chat, convert, and CV AI routes (Phase 1 hardening), plus
  billing plan-limit enforcement from Stage 3B.
- **Webhook signatures:** HMAC-SHA256, constant-time compare,
  idempotent event store (Stage 3C, smoke-verified); billing webhook
  returns 403 when billing is off, 400 on bad signature.
- **Auth/session:** BetterAuth with hardened config from Phase 1;
  private routes (library, billing) redirect/require session and are
  robots-disallowed + noindex.
- **Secrets:** no live keys in repo; billing test-mode guard refuses
  `sk_live_`/`rk_live_` keys; `BILLING_MODE=live` behaves as off.

## Awaiting Naimat's decisions / deployment

- CSP rollout after preview-iframe testing.
- HSTS at Caddy when Stage 4 activation happens.
- Payment provider (webhook adapter is provider-agnostic test mode).

## Verified

Typecheck, full smokes (i18n 807 keys, billing webhook checks), and
`next build` re-run green for this chunk.

## Stage 10B re-audit (2026-12-25)

Headers in `next.config.ts` at that audit: `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, and CSP remains `Content-Security-Policy-Report-Only` — report-only, no enforcement claimed. Auth-ui wiring added no header change. No new claim. (Later on 2026-12-25 `X-Frame-Options` was removed and CSP `frame-ancestors` set to `*` so the preview iframe can embed the app.)

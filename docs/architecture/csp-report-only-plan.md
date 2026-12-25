# CSP Report-Only Plan (Stage 4Y)

Date: 2026-12-25.

## Implemented now (safe)

`Content-Security-Policy-Report-Only` header on all routes in
`next.config.ts`. Report-only never blocks anything, so existing
behavior cannot break. Policy drafted around what the app uses today:

- `default-src 'self'`
- `script-src 'self' 'unsafe-inline' 'unsafe-eval'` (Next inline
  bootstrap + direction script; tighten later with nonces)
- `style-src 'self' 'unsafe-inline'`
- `img-src 'self' data: blob: https:` (uploads, previews, OG images)
- `font-src 'self' data: https://cdn.jsdelivr.net` (layout preconnect)
- `connect-src 'self' https:` (API + provider calls)
- `frame-ancestors *` (preview iframe is cross-origin), `base-uri 'self'`, `form-action 'self'`

## Path to enforcement (gated)

1. Deploy with report-only; collect violations in browser consoles /
   a report endpoint (none wired yet — adding `report-to` needs a
   collection decision).
2. Fix or allowlist real violations (preview iframe, fonts, OG).
3. Move scripts to nonces and drop `'unsafe-inline'`/`'unsafe-eval'`.
4. Flip to enforcing `Content-Security-Policy` only after a clean
   report window and Naimat's go-ahead.
5. Rollback at any point: remove the header; nothing depends on it.

## Verified

Typecheck, full smokes (i18n 807 keys, contract), and `next build`
re-run green for this chunk.

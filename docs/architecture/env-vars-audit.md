# Env Vars Audit (Stage 5B)

Date: 2026-12-25. Every `process.env.*` read in `src/`, `scripts/` and
config was compared with `.env.example`.

## Result

`.env.example` already documented all operator-facing variables with
safe defaults: required auth/database values are placeholders, billing
vars are commented out at test-mode/inert defaults, AI/email are
optional, rate limits have sane values. One gap fixed:
`RESULT_CACHE` (bounded conversion cache, `off` disables) is now
documented, commented out.

Internal/debug reads intentionally not in `.env.example`:
`NODE_ENV`, `NEXT_RUNTIME` (framework), `DEBUG_FIT`, `DISABLE_FIT`
(PDF→DOCX fit debugging).

## Secret hygiene

- Only `.env.example` is tracked in git; `.env` and `.env*.local`
  variants are gitignored.
- No live provider keys in source; `sk_live_`/`rk_live_` appear only
  in the test-mode refusal guard.
- Billing stays inert: `BILLING_MODE` unset/off by default, `live`
  deliberately behaves as off until the owner's Stage 4 decision.

## Verified

Typecheck, full smokes (i18n 807 keys, contract), and `next build`
re-run green for this chunk.

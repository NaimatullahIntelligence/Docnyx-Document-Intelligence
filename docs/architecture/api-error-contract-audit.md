# API Error Contract Audit (Stage 4U)

Date: 2026-12-25. Static audit of `src/app/api/**`.

## Contract found — consistent

- 151 error responses use `{ ok: false, error: <message> }`;
  successes use `{ ok: true, ... }`. No route returns a bare string
  or a different error envelope.
- Status codes follow convention: 400 invalid body, 401/403 auth and
  billing-disabled, 422 unprocessable document (PdfError), 429 rate
  limit and plan limit (with `retry-after` / plan decision fields),
  500 processing failure, 503 busy/unavailable.
- Machine-readable `code` fields exist where clients branch:
  `plan_limit_exceeded`, `billing_disabled`, `invalid_signature`,
  checkout error codes.
- Error messages are English server strings; user-facing Arabic/
  English copy lives in the dictionary (`state.*`, `converter.error*`,
  `auth.error*`) and is selected client-side. Localizing server
  messages would need a locale header contract — decision item.

## Fix applied

- Billing webhook 400s now carry codes like their neighbours:
  `invalid_payload`, `malformed_event` (additive, no shape change).

## Decision items

- Locale-aware server error messages (Accept-Language contract).
- Whether `timingMs` stays in public error bodies.

## Verified

Typecheck, full smokes (i18n 807 keys, billing webhook checks), and
`next build` re-run green for this chunk.

## Stage 10F re-audit (2026-12-25)

Error shape unchanged: plan-limit blocks throw `PlanLimitError` with status 429 and code `plan_limit_exceeded` (`src/lib/billing/enforcement.ts`, `src/lib/server/plan-limits.ts`); rate-limit and AI-budget guards return 429 responses (`src/lib/server/rate-limit.ts`). Billing off never blocks. Auth-ui wiring added no error-shape change. No new claim.

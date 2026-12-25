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

## Local production HTTP verification (2026-12-26)

Repeatable: `scripts/http-smoke.ts` (`bun run smoke:http`,
`DOCNYX_BASE_URL`), run against a local production server
with dummy env only. Verified: `/api/status` 200 with
limits; security headers present on API responses;
unauthenticated `/api/documents`, `/api/api-keys`,
`/api/workflows`, `/api/webhooks` all 401
`{ok:false,error}`; unknown route 404; DELETE
`/api/status` 405; malformed JSON 400; key pages 200.
`/api/health` answered 503 `db:"down"` honestly with the
dummy database — DB-backed checks are not-run until a real
database exists.

Gap found and fixed: an oversized upload returned **500**.
`decodeFiles` now throws `UploadError` carrying its HTTP
status (413 per-file/total limit, 400 no file / too many /
empty), and all nine upload routes (convert, batch, chat,
intelligence, ocr, os, spreadsheets, v1 convert, cv parse)
return that status. Re-verified over HTTP: oversized
26 MB upload is now 413, no-file is 400.

## Error-status sweep (2026-12-26)

Probed every API route over local production HTTP with
client errors (malformed input, unknown operation,
unsupported/corrupt file, missing fields). Most already
answer correctly: unknown operation 400/422, missing CV/job
fields 400, billing checkout invalid 400, webhook while
billing disabled 403, unauthenticated 401.

Gaps found and fixed: a corrupt PDF/DOCX returned **500**
with a raw parser-library message ("Invalid PDF
structure.", jszip central-directory text) from
`/api/convert` and `/api/intelligence`, and the OS route
embedded the raw parser message per document. A shared
`clientInputError()` helper now maps damaged/unsupported
input to **422** with a clean message; it is wired into
operations (convert/batch/v1), intelligence, chat, ocr,
spreadsheets, generate, and the OS per-document error.
Genuine server errors still return 500. Corrupt PDF/DOCX
checks are locked in `scripts/http-smoke.ts`. DB-backed
routes (documents/workflow/webhook records) remain
not-run without a real database; their unauthenticated
401 shape is verified.

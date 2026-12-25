# Error Handling Audit (Stage 5L)

Date: 2026-12-25. Product name lock: **DOCNYX — Documents
Intelligence (Documents OS)** — a Documents OS (intake, OCR,
classify, extract, automate), not just a converter.

## Already in place

- Route error boundary (`src/app/error.tsx`): dictionary-wired
  heading/body/retry (`system.serverErrorHeading`,
  `state.somethingWrong`, `system.tryAgain`), error logged.
- Not-found and offline pages dictionary-wired (4S).
- API error contract audited in 4U: one `{ ok: false, error }`
  envelope, conventional status codes, machine-readable codes where
  clients branch.
- Health probe returns generic errors without leaking internals (5C).
- Upload/plan/rate-limit failures return actionable messages with
  correct status codes (400/413-style limits, 429 with fields).

## Fixed now

- Added `src/app/global-error.tsx`: the last-resort boundary for
  root-layout errors, which previously fell through to the framework
  default. Self-contained html/body, exact locked product name,
  retry via `reset`, error logged.

## Gaps (documented, not changed)

- No error-reporting service wired; console logging only until a
  deployment-stage decision (free-tier constraint).
- Client failure states for share/print/duplicate/archive/undo
  await those surfaces; dictionary keys are ready (949 keys).

## Verified

Typecheck, full smokes (i18n 949 keys, contract), and `next build`
re-run green for this chunk.

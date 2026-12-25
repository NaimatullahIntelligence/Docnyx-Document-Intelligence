# Smoke Coverage Audit (Stage 4V)

Date: 2026-12-25.

## Existing coverage — broad

19 smoke scripts: env, api, ocr, generate, cv, auth, benchmark, docx,
mixed, translate, tables, fidelity, scale, guides, os, i18n, marks,
billing, plus the main smoke. The i18n smoke also covers format-guide
helpers (numbers, dates, file sizes, CLDR plurals, bidi isolation);
billing smoke covers entitlements, enforcement, checkout guard,
webhook signature/idempotency, invoices, and the durable-store
interface.

## Gap closed

- New `scripts/contract-smoke.ts` (`smoke:contract`): locks in the
  Stage 4T security headers, Stage 4U webhook error codes, and the
  billing live-mode guard reference so later chunks cannot silently
  drop them.

## Still not covered (needs live environment / decisions)

- Authenticated round-trips, live HTTP smokes, browser/visual checks.
- Docker build (no Docker CLI on the verification machine).
- Phase 0 Arabic OCR benchmark (only on Naimat's go-ahead).
- Payment provider integration (provider undecided, test-mode only).

## Verified

Typecheck, full smokes including the new contract smoke (i18n 807
keys), and `next build` re-run green for this chunk.

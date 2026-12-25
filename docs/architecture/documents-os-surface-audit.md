# Documents OS Surface Audit (Stage 5M)

Date: 2026-12-25. Vision lock: **DOCNYX — Documents Intelligence
(Documents OS)** is the product; the converter is one tool inside
it. Pipeline: intake, OCR, classify, extract, automate.

## Surface checked

- `/os` workspace page: multi-file intake, native text extraction
  with OCR suggestion when no text layer, deterministic
  classification, field extraction, suggested actions (convert,
  summarize, tables, CV import, ask in chat via the 4B bridge).
- Dictionary-wired title/description (`os.title`,
  `os.description`); structured data (WebApplication, breadcrumb,
  FAQ) present.
- Plan metering counts OS actions per file (3B), billing off never
  blocks.

## Fixed now

- Eyebrow "Document OS" → "Documents OS" to match the locked
  vision wording.
- Structured-data application name → exact locked product name
  "DOCNYX — Documents Intelligence (Documents OS)".

## Gaps (documented, not changed)

- Pipeline explainer copy on `/os` is English-only; Arabic needs
  Ashu copy keys before wiring (no invented Arabic).
- Automations surface exists at `/automations`; deeper automation
  rules are a product decision, not an audit fix.
- Browser/visual verification of the workspace remains not run.

## Verified

Typecheck, full smokes (i18n 949 keys, contract, os), and
`next build` re-run green for this chunk.

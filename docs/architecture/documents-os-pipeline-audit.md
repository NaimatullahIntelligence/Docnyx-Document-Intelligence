# Documents OS pipeline audit (Stage 7C)

Vision lock: **DOCNYX — Documents Intelligence (Documents OS)**
is the whole Documents OS — intake, OCR suggestion, classify,
extract fields, suggested actions, chat bridge — not only a
converter. Phase 0 OCR benchmark is not part of this audit; it
stays gated on Naimat's explicit go-ahead.

Already covered before 7C (evidence: `scripts/os-smoke.ts`):

- Deterministic classification of invoice, CV, contract, bank
  statement, receipt, letter, notes, unknown; spreadsheet by
  extension/MIME (xlsx 95, csv).
- Field extraction (email, IBAN, amounts, VAT/TRN),
  deduplication, no empty label/value.
- Language detection English / Arabic / mixed / unknown.
- Suggestions per type: invoice actions, scanned PDF puts OCR
  first (`ocrPdf`), image `ocrImage` + make-PDF, CV import;
  every suggestion internal href or known endpoint + op.
- Chat bridge round-trip, malformed/foreign payload rejected,
  Ask-in-chat suggestion when text exists.

Gaps found and closed in 7C (new smoke checks):

- Empty/whitespace-only intake classifies unknown, zero words,
  no fields extracted.
- Unsupported file (zip, no text) classifies unknown and its
  suggestions stay internal.
- Arabic invoice text detects Arabic and classifies as
  invoice (confidence 91 on the sample).
- Determinism: identical input gives identical analysis.
- Multi-file intake: batch analysis keeps each of the 8 sample
  documents independent and correctly classified.

Still not run / gated: Phase 0 OCR benchmark (explicit
go-ahead only), browser/visual check of the OS surface,
authenticated round-trips, live HTTP against a running server.

## OS + intelligence + generate over HTTP (2026-12-26)

Verified over real HTTP with the bundled samples.
Arabic invoice PDF: OS answers 200, `needsOcr:true`
(the sample has no text layer), type invoice from the
filename signal, fields empty — nothing invented, OCR
suggested as next action. Bilingual letter PDF: OS
type letter (confidence 71), real extracted email
field `alex@example.com`. Intelligence over HTTP:
classify, extractFields, extractEntities, summarize,
extractTables all 200 with real content from the letter
(email entity found; empty invoice fields stay empty
with confidence 0); compare of identical files reports
0 modified/added/removed. Generate studio: PDF sample
200 with `%PDF` output. OS letter/invoice, classify and
generate checks are locked in `scripts/http-smoke.ts`.
OCR itself was not run here (Phase 0 stays owner-gated);
DB/live checks not-run.

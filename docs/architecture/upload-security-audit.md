# Upload Security Audit (Stage 5D)

Date: 2026-12-25. Uploads arrive as base64 JSON and are decoded in
`src/lib/server/files.ts` (`decodeFiles`), shared by convert, batch,
chat, intelligence and CV parse routes.

## Already in place

- Per-file cap 25 MB, total cap 60 MB, empty files rejected.
- File names sanitized (`path.basename`, character allowlist, 120-char
  cap) before any use in output names.
- MIME type detected from magic bytes (PDF/JPEG/PNG/ZIP-family/JSON/
  text), not trusted from the client; DOCX/XLSX distinguished inside
  the ZIP signature by extension.
- Downstream budgets: OCR page/image caps, PDF page budgets, OS
  workspace file cap (8) and text cap, rate limiting on processing
  routes, weighted queue from Stage 1C.
- Files are processed in memory; no upload is written to a public
  path or served back by name.

## Fixed now

- **File-count cap:** `decodeFiles` had no count limit; now
  `MAX_FILES = 20` per request (matches the OCR image precedent).
- **Pre-decode size check:** oversized base64 payloads are rejected
  by length before allocating the decoded buffer, so a huge payload
  cannot force a huge allocation first.

## Remaining risks (documented, not changed)

- `xlsx` 0.18.5 parses user spreadsheets — top dependency risk, see
  `dependency-audit.md`.
- ZIP-based formats (DOCX/XLSX) are parsed by libraries; decompression
  bombs are bounded by the 25 MB input cap and page budgets, but a
  dedicated uncompressed-size guard would be stronger.
- No antivirus scanning; acceptable for in-memory processing with no
  re-hosting, revisit if files are ever stored/shared.

## Verified

Typecheck, full smokes (i18n 807 keys, contract), and `next build`
re-run green for this chunk.

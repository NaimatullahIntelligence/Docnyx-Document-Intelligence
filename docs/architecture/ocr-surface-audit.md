# OCR surface audit (Stage 7O)

**Phase 0 Arabic OCR benchmark NOT run** — gated on
Naimat's explicit go-ahead. This audit covers the existing
surface only.

Routes: ocr-image / ocr-pdf in the catalog (7D), handler
`src/app/api/ocr/route.ts`. Language selection: user choice
wins; "auto" uses Tesseract OSD script detection with a
confidence floor (1.5) mapping Arabic → ara+eng; codes
sanitized (no path/arbitrary input), max 6, default eng.
Confidence reporting: per-page confidence + language in
exports (HTML/JSON/XLSX), mean confidence in result,
rotation retry below threshold, AI/vision escalation only
when configured and inside budget. Page/byte budgets from
1C/5D bound large scans; empty/corrupt inputs fail through
upload guards + API error shape. OS suggests OCR first for
scanned PDFs/images (7C).

Smoke (os): ara/eng+ara passthrough, code sanitization,
empty → eng, user Arabic wins, auto Arabic script → ara,
low script confidence → eng fallback.

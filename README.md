# DOCNYX — AI Document Intelligence Platform

Convert, OCR, analyse, compare and translate documents. Free utility tools, Arabic and English OCR, and AI answers
grounded in the pages they came from.

## What works today

| Area | Tools |
| --- | --- |
| Conversion | PDF → Word (editable styled text with bold/italic/underline/colour, centred/justified paragraphs, floating logo/stamp/signature images, real Word tables, scanned pages kept as images, visual-order Arabic fixed to logical order, longer letters compressed to keep their original page count with sign-off and footer intact) · PDF → Excel, CSV, text, HTML, images · images → PDF · Word → PDF |
| PDF operations | merge, split, extract pages, rotate, compress, page numbers, watermark |
| OCR | images and scanned PDFs in any Tesseract language, auto language/orientation, confidence scores |
| Intelligence | summarise, extract tables, extract entities, classify, extract fields to JSON/CSV, compare documents |
| AI chat | multi-document question answering with page citations |
| Batch | run one operation across many files, per-file status, results as a ZIP |
| Spreadsheets | column typing, totals, averages, missing values, duplicates, anomaly and time-series detection |
| Generation | structured brief to DOCX, XLSX, PPTX or PDF |
| OCR upgrades | adaptive preprocessing, deskew, auto-rotation, native-text reuse, junk-layer cleanup, visual-order Arabic correction, selectable-DPI searchable PDF, DOCX with embedded page images plus HTML/Markdown/JSON/XLSX/CSV exports, optional AI vision escalation for low-confidence pages |

Repository: `github.com/NaimatullahIntelligence/Docnyx-Document-Intelligence` (branch `master`)

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Bun

Accounts and the synced library: Better Auth (email and password) on Neon PostgreSQL
with Drizzle ORM. Sign-up is optional — every tool still works without an account.

Document engine (all TypeScript, no external services):

- `pdfjs-dist` — text extraction with coordinates, page rendering
- `pdf-lib` — writing and manipulating PDFs
- `@napi-rs/canvas` — rasterising pages for images and OCR
- `tesseract.js` — OCR (WASM, `eng` / `ara` / `eng+ara`)
- `mammoth`, `xlsx`, `docx` — Word and Excel handling

AI layer is provider-agnostic (any OpenAI-compatible endpoint): `openai`, `groq`,
`together`, `ollama`. Without a key, AI features degrade to a deterministic
extractive mode instead of failing.

## Getting started

```bash
bun install
bun run dev          # http://localhost:4000
bun run typecheck
bun run smoke        # PDF engine checks (no server needed)
bun run smoke:docx   # PDF → Word fidelity checks (no server needed)
bun run verify:docx <file.pdf|dir>  # per-document pages/coverage/footer report
bun run smoke:mixed  # RTL/LTR direction, Arabic numerals, image roles
bun run smoke:translate # layout-preserving PDF translation checks (no server needed)
bun run smoke:tables # table confidence scoring and AI-repair guard (no server needed)
bun run smoke:marks  # stamp/signature detection on OCR-only page rasters (no server needed)
bun run smoke:benchmark # OCR engine comparison harness self-check (no server needed)
bun run smoke:api    # live API checks against the dev server
bun run smoke:generate # document generation checks (no server needed)
```

Optional AI configuration:

```bash
cp .env.example .env
# set AI_PROVIDER and AI_API_KEY
# optional: AI_VISION_MODEL for AI OCR escalation (must accept images)
```

Accounts and the synced library:

```bash
# set DATABASE_URL (Neon PostgreSQL) and BETTER_AUTH_SECRET in .env
bun run db:generate   # generate a migration after schema changes
bun run db:migrate    # apply migrations
bun run db:studio     # inspect the database
```

## Architecture

```
Browser → Route Handlers (/api/convert, /api/batch, /api/ocr, /api/intelligence,
        /api/chat, /api/spreadsheets, /api/generate, /api/documents)
        → document engine (pdfjs / pdf-lib / tesseract / canvas)
        → AI provider layer (optional, pluggable)
        → library (server rows per account, plus a local browser fallback)
```

- Plan and rationale: [`docs/architecture/PLAN.md`](docs/architecture/PLAN.md)
- Remaining phases: [`docs/architecture/ROADMAP.md`](docs/architecture/ROADMAP.md)

## Principles

- **Evidence over generation.** Answers cite pages; extraction keeps the source page of every field.
- **Deterministic where it matters.** Comparison, numeric analysis, classification and OCR confidence are computed, not guessed.
- **Honest about limits.** Scanned PDFs, lossy compression and simplified conversions are reported, never hidden.
- **Privacy.** Files are processed in memory for the job, never stored, never used for training, never visible to another user.
- **No artificial sign-up wall.** Free tools work immediately; an account only adds a synced history.

## Status and limitations

- Phases 0–4 are substantially complete. Accounts and the synced library are shipped; billing, workflows, APIs and enterprise features are in the roadmap, not shipped.
- Conversion fidelity is reported per job. Text-layer PDFs convert well; scanned documents should go through OCR.
- DOCNYX does not hold compliance certifications and does not claim any.

## Licence

MIT

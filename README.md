# DOCNYX — Documents Intelligence (Documents OS)

**DOCNYX — Documents Intelligence (Documents OS)** understands documents in
one workspace: it classifies them, extracts their fields, and suggests the
next action, in Arabic and English. Arabic name:
**ذكاء المستندات (نظام تشغيل المستندات)**. After this first mention the
product is DOCNYX; short forms are only for small spaces.

Arabic and English as first-class citizens.

DOCNYX is a self-hostable web app for the documents people actually deal with at
work: CVs and cover letters, scanned Arabic and English paperwork, PDFs that need
to become editable, and spreadsheets that need to be understood. It converts, OCRs,
compares, translates and analyses files, and the AI answers cite the pages they came
from. Every tool works without an account.

Two things set it apart from a generic converter:

- **A real CV workflow.** Write a CV once, keep dated versions, tailor it to a job,
  generate a matching cover letter, and export clean PDF or Word, with
  optional AI help only when you explicitly ask for it.
- **Arabic and English, handled properly.** OCR, layout-preserving translation and
  PDF → Word conversion that corrects visual-order Arabic back to logical reading
  order, keeps RTL/LTR runs in the right direction, and preserves Arabic numerals.

## What works today

| Area | Tools |
| --- | --- |
| CV suite | builder with dated versions · PDF/Word export · import an existing CV · job-match analysis · tailored rewrite · cover letter · outreach notes · template library · optional AI help (off unless requested) |
| Conversion | PDF → Word (editable styled text, real tables, float images, scanned pages kept as images, Arabic fixed to logical order) · PDF → Excel, CSV, text, HTML, images · images → PDF · Word → PDF |
| PDF operations | merge, split, extract pages, rotate, compress, page numbers, watermark |
| OCR | images and scanned PDFs in any Tesseract language, auto language/orientation, confidence scores, adaptive preprocessing, deskew, searchable PDF, DOCX/HTML/Markdown/JSON/XLSX/CSV exports, optional AI vision escalation for low-confidence pages |
| Intelligence | summarise, extract tables, extract entities, classify, extract fields to JSON/CSV, compare documents |
| AI chat | multi-document question answering with page citations |
| Batch | run one operation across many files, per-file status, results as a ZIP |
| Spreadsheets | column typing, totals, averages, missing values, duplicates, anomaly and time-series detection |
| Generation | structured brief to DOCX, XLSX, PPTX or PDF |

Repository: `github.com/NaimatullahIntelligence/Docnyx-Document-Intelligence` (branch `master`)

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Bun

Accounts and the synced library use Better Auth (email and password) on PostgreSQL
(Neon in the reference deployment) with Drizzle ORM. Sign-up is optional — every
tool works without an account.

The document engine is all TypeScript, no external services:

- `pdfjs-dist` — text extraction with coordinates, page rendering
- `pdf-lib` — writing and manipulating PDFs
- `@napi-rs/canvas` — rasterising pages for images and OCR
- `tesseract.js` — OCR (WASM, `eng` / `ara` / `eng+ara`)
- `mammoth`, `xlsx`, `docx` — Word and Excel handling

The AI layer is provider-agnostic (any OpenAI-compatible endpoint: `openai`, `groq`,
`together`, `ollama`). Without a key, AI features degrade to a deterministic
extractive mode instead of failing.

## Local development

```bash
bun install
bun run dev          # http://localhost:4000
bun run typecheck
```

Smoke checks (none of these need a server):

```bash
bun run smoke          # PDF engine checks
bun run smoke:cv       # CV builder and export checks
bun run smoke:docx     # PDF → Word fidelity checks
bun run smoke:mixed    # RTL/LTR direction, Arabic numerals, image roles
bun run smoke:translate # layout-preserving PDF translation checks
bun run smoke:tables   # table confidence scoring and AI-repair guard
bun run smoke:marks    # stamp/signature detection on OCR-only rasters
bun run smoke:benchmark # OCR engine comparison harness self-check
bun run smoke:generate # document generation checks
bun run smoke:env      # production environment guard checks
```

Live checks (need `bun run dev` running): `bun run smoke:api`, `bun run smoke:ocr`,
`bun run smoke:auth`.

Optional configuration — copy the example env file and fill in what you need:

```bash
cp .env.example .env
# AI: AI_PROVIDER and AI_API_KEY, optional AI_VISION_MODEL for OCR escalation
# Accounts: DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL
```

Database migrations:

```bash
bun run db:generate   # generate a migration after schema changes
bun run db:migrate    # apply migrations
bun run db:studio     # inspect the database
```

## Deployment

`docs/DEPLOYMENT.md` walks through the zero-budget reference setup end to end:
Oracle Cloud Always Free ARM VM + Neon PostgreSQL, Docker Compose, Caddy for
automatic HTTPS, backups and updates. In production the app refuses to start if
`DATABASE_URL`, `BETTER_AUTH_SECRET` or `BETTER_AUTH_URL` is missing or malformed,
rather than running with insecure defaults.

## Architecture

```
Browser → Route Handlers (/api/convert, /api/batch, /api/ocr, /api/intelligence,
        /api/chat, /api/spreadsheets, /api/generate, /api/documents, /api/cv)
        → document engine (pdfjs / pdf-lib / tesseract / canvas)
        → AI provider layer (optional, pluggable)
        → library (server rows per account, plus a local browser fallback)
```

- Architecture docs index: [`docs/architecture/README.md`](docs/architecture/README.md)
- Plan and rationale: [`docs/architecture/PLAN.md`](docs/architecture/PLAN.md)
- Remaining phases: [`docs/architecture/ROADMAP.md`](docs/architecture/ROADMAP.md)

## Principles

- **Evidence over generation.** Answers cite pages; extraction keeps the source page of every field.
- **Deterministic where it matters.** Comparison, numeric analysis, classification and OCR confidence are computed, not guessed.
- **Honest about limits.** Scanned PDFs, lossy compression and simplified conversions are reported, never hidden.
- **Privacy.** Storage, retention and sharing details are being
  confirmed before any privacy claim is published; the CV builder keeps
  work local-first and AI help is optional and explicit.
- **No artificial sign-up wall.** Free tools work immediately; an account only adds a synced history.

## Status

DOCNYX is a working beta under active development, not a finished product and
not yet publicly deployed. The tools, the CV suite, accounts, the synced
library, country CV templates, guides, the Documents OS workspace and an
Arabic/English interface dictionary (1155 keys in each language;
Ashu's v8 merge set of 879 keys is reconciled 879/879 by content,
with the 6 English wording conflicts adopted from v8) are in the
repo and smoke-tested. Ashu's held sets stay held: pricing 18,
placeholder 267 and draft 1340 keys await their decisions. The Priority 1
frontend surfaces are complete: document detail, invoice detail,
print, upload queue, shared dropzone, export menu, appearance
settings, account overview, a test-mode checkout step, and document
duplicate. The command palette searches tools, CV pages, guides and saved documents. Interface copy is dictionary-driven in English and Arabic;
25 aria-labels still await translated keys (dictionary 1155; re-audited Stage 9L, no new hardcoded English; accessibility/RTL re-audited Stage 9P, browser/screen-reader check not run; performance/bundle re-audited Stage 9T, Lighthouse not run, no bundle-size claim; SEO/metadata re-audited Stage 9X, live crawl not run; security headers re-audited Stage 10B, CSP report-only; API error contract re-audited Stage 10F, 429 plan-limit shape unchanged; Wave 1 approved values wired — password minimum 10, verification expiry 24h, reset expiry 1h, upload 25/60 MB, formats PDF/JPG/PNG/TXT/DOCX/XLSX; auth Wave 1 re-audited Stage 10L — password 10, verification 24h, reset 1h; upload Wave 1 re-audited Stage 10P — 25 MB/file, 60 MB total, hero formats PDF/JPG/PNG/TXT/DOCX/XLSX, Document OS accept broader documented); 26 of 142 better-auth-ui localization strings are wired to dictionary keys, the remaining 116 documented awaiting copy; the
Priority 1 surfaces were re-audited for accessibility and RTL. Billing
exists in test mode only: it is inert by
default, takes no live charges, and cannot be switched live by environment
alone. Public pages carry no unconfirmed pricing or unlimited claims.
Deployment, a public domain and monetisation are gated on the owner's
decisions; see the ops runbook in the architecture index. Conversion fidelity
is reported per job — text-layer PDFs convert well, scanned documents should
go through OCR. DOCNYX holds no compliance certifications and claims none.

## Licence

MIT.

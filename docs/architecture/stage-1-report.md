# Stage 1 final report

Status: **Stage 1 complete.** Stage 2 has not been started. This report is the
re-audit the staged plan required before moving on.

## What shipped

| Commit | Scope |
|---|---|
| `bfa62c1` | Locked the staged gap-closing plan |
| `fb9c31d` | 1A: robust table detection (blank/wrapped cells), typed Excel/CSV export |
| `b8211d3` | 1A: structure-faithful DOCX→PDF (headings, styling, lists, tables, images) |
| `1d22380` | 1A: conversion fidelity audit and honest limits |
| `c0fed66` | 1B: bilingual CV content library + deterministic ATS audit + country notes |
| `948d899` | 1C: weighted processing queue, streamed OCR rendering, bounded result cache |
| `cbfbc48` | 1C: PDF-to-image page/scale bounds |

Detailed evidence lives in:

- `docs/architecture/conversion-fidelity.md` (1A before/after, measured)
- `docs/architecture/processing-scale.md` (1C profile, limits, degradation)
- `scripts/cv-smoke.ts`, `scripts/fidelity-smoke.ts`, `scripts/scale-smoke.ts`

## 1A — Conversion fidelity vs Adobe / ABBYY

Fixed:

- Table detection no longer drops a table for one blank or wrapped cell. The
  invoice fixture now finds both tables (5×6 English, 4×3 Arabic) instead of
  zero.
- PDF→Excel writes typed cells (numbers, thousands separators, currency,
  percentages, accounting negatives) with number formats; leading-zero codes
  stay text.
- PDF→CSV is tabular when tables exist, with page/table columns, instead of one
  row per visual line.
- DOCX→PDF keeps headings, inline bold/italic, lists, ruled tables and images
  through a real HTML parse and pdf-lib render, instead of flattening to raw
  text.

Still behind Adobe/ABBYY (honest):

- **Original fonts are not reproduced.** DOCX→PDF substitutes Helvetica/DejaVu;
  PDF→DOCX approximates font families. Exact typeface metrics differ.
- **Complex layout is approximated.** Multi-column flows, text boxes, page
  breaks, floating objects and merged table cells are not faithfully
  reconstructed. Wide/graphic-heavy layouts remain the biggest visual gap.
- **OCR accuracy is lower.** Tesseract trails ABBYY on handwriting, degraded
  scans, unusual scripts and dense tables. The optional AI vision path helps
  only when the user configures a provider.
- **Arabic extraction quirk.** Lam-alef can merge in extracted Arabic headers
  (`الإيرادات` → `اإليرادات`). Shaping/rendering is correct; this is a text
  extraction edge case.
- **PDF→Excel has values, not formulas**, and flattens all tables into one CSV.

## 1B — CV content + ATS vs Zety / Resume.io

Shipped:

- 15 job-family libraries covering software, data, product, design, marketing,
  sales, support, finance, HR, operations, project management, healthcare,
  education, engineering trades and administration.
- Every family has EN+AR summaries, skills, at least four EN+AR bullets and ATS
  keywords; generic fallback bullets are bilingual too.
- Deterministic `atsAudit()` with weighted checks for contact, sections, dates,
  bullet coverage, quantified evidence, summary length, clarity, keyword
  coverage against a pasted job description, and format risks.
- Per-country ATS notes for all 33 supported country packs (Gulf, South Asia,
  Europe, Americas, Africa, Asia-Pacific).
- Report surfaced in `/api/cv/analyze`, `/api/cv/match`, the CV intelligence
  panel and the job matcher, with copyable EN+AR content ideas.
- No model call anywhere in the audit; AI assist remains opt-in and separate.

Still behind Zety/Resume.io (honest):

- Template visual polish and brand finish are behind a mature commercial builder.
- No live job-board integrations or recruiter-side validation data.
- Arabic UI chrome is still limited; the content is bilingual but the interface
  is English-first (Stage 2D).
- ATS rules are heuristic and cannot guarantee any specific employer's parser.

## 1C — Processing scale/limits

Shipped:

- Weighted in-process queue: capacity 2, heavy OCR/conversions weight 2, queue 8,
  wait 30 s; 503 + `retry-after` with a clear "server busy" message.
- Batch acquires a slot per file and reports busy items individually.
- OCR renders pages lazily with `renderPdfPageStream` instead of holding every
  page bitmap; embedded DOCX images are capped at 24 MB with a warning.
- Page/file budgets: 50 scanned OCR pages, 20 OCR images, 100 PDF-to-image
  pages; scale clamped to 0.5–4×.
- Bounded LRU result cache: SHA-256 key over op/options/bytes, 32 MB total,
  4 MB per entry, 10 min TTL, 200 entries, in-flight request sharing.
- `/api/status` exposes limits, queue snapshot and cache stats.

Measured in the sandbox (x64, not the target ARM VM):

| Path | Time | RSS delta |
|---|---:|---:|
| pdfToText (2 pages) | 165 ms | 19 MB |
| pdfToCsv (2 tables) | 40 ms | ~0 MB |
| pdfToXlsx (2 tables) | 62 ms | 7 MB |
| pdfToDocx (2 pages) | 113 ms | 11 MB |
| docxToPdf (1 page) | 97 ms | 16 MB |
| OCR 2 pages @300 dpi | 5.1 s | ~410 MB |

Still open:

- No horizontal scaling; queue and cache are per process.
- No disk-backed job queue or resume-after-restart.
- Cache is warm-only and lost on restart.
- Target-VM and long-document stress runs are not done.

## Verification (final HEAD `cbfbc48`)

- `bun run typecheck` — pass
- `bun run smoke` — pass
- `bun run smoke:fidelity` — pass
- `bun run smoke:scale` — pass
- `bun run smoke:cv` — pass (also at `c0fed66`)

## Unverified / honest caveats

- No build was run: `next build` is too heavy for the sandbox (documented
  environment constraint).
- No live HTTP checks (`smoke:ocr`, `smoke:api`) were run; they need the dev
  server, and the OCR changes were exercised by the local profile and typecheck.
- No browser or visual verification; the agent cannot view images. UI changes
  were verified by typecheck and response-path review only.
- No measurement on the 2 OCPU / 12 GB ARM target; sandbox numbers are
  directional.
- No 50-page 400 dpi OCR, 20-image OCR or 100-page PDF-to-image stress run.
- Zero-budget constraint held: no paid services, no new dependencies, open
  assets only.

## Re-audit: ranked remaining gaps

Big (Stage 2 candidates, not started):

1. Faithful font/layout reconstruction for DOCX↔PDF and complex PDFs.
2. Merged-cell and multi-page table reconstruction in Excel/Word.
3. Horizontal scale-out (shared queue/cache) and disk-backed jobs.
4. Arabic-first interface and deeper Gulf ATS localisation (Stage 2D).
5. Flagship autonomous document workflow with approval gates (Stage 2C).

Small (safe follow-ups):

1. Lam-alef extraction normalisation edge cases.
2. PDF→Excel formulas and richer merged-cell metadata.
3. Split-page output cap for `splitPdf` mode "each".
4. Optional cache statistics on the admin/status UI.
5. More OCR fixtures (handwriting, rotated tables, mixed scripts).

No Stage 2, 3 or 4 work was started.

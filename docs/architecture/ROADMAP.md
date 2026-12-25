# DOCNYX Roadmap — Phases 3 to 7

Phase 0–2 (foundation, MVP utilities, document intelligence) are implemented. This
document records what remains, in the order the blueprint prioritises it.

## Test-environment notes

- `bun run smoke:docx` renders output through LibreOffice to count pages. On CI
  and sandboxes whose LibreOffice substitutes wider fonts, the "long body rendered
  2 pages, expected 1" check can fail as a **false alarm**; the same PDF opened in
  Microsoft Word is confirmed 1 page. Do not change converter logic to chase this —
  treat it as environment-dependent and verify against Word when in doubt.

## Staged gap-closing plan (locked decision)

We close the competitor gaps in four ordered stages. Live deployment, publishing,
domain and monetisation **activation** come last because the product is not live
yet. The payment *system code* is built early (Stage 3) but stays inert until
environment flags are configured — no live keys, no charges, no paid accounts.

1. **Stage 1 — Core quality gaps (start now).**
   - 1A. Conversion fidelity vs Adobe/ABBYY: audit PDF→DOCX, PDF→Excel and the
     OCR exports against hard synthetic fixtures, fix the biggest losses
     (layout, tables, fonts, images, RTL) and add before/after smoke assertions.
     **Complete** — see `docs/architecture/conversion-fidelity.md`.
   - 1B. CV content and ATS validation at scale vs Zety/Resume.io: role-based
     bullet/summary libraries and skills taxonomies (EN + AR), a stronger
     deterministic ATS checker (keyword coverage, format risks, section
     completeness, quantified impact) and per-country ATS notes. **Complete.**
   - 1C. Processing scale/limits on a small machine: profile OCR/batch/convert
     memory and CPU, add streaming/chunking, a bounded job queue, graceful
     degradation with clear limit messaging, safe caching, and a light
     load-style smoke. **Complete** — see
     `docs/architecture/processing-scale.md`.

   Stage 1 re-audit and report: `docs/architecture/stage-1-report.md`.
2. **Stage 2 — Growth + flagship. Complete** — see
   `docs/architecture/stage-2-report.md`.
   - 2A. Internal-link and structured-data pass on country/tool pages.
     **Complete.**
   - 2B. Gulf/South Asia/Europe CV guides library feeding country templates.
     **Complete** — 16 markets, 6 with full Arabic sections.
   - 2C. Flagship Autonomous Document OS (intake → OCR → classify → extract →
     automate with explicit user approval). **Complete.**
   - 2D. Arabic-first bilingual wedge deepening. **Complete** — bilingual shell
     and Arabic SEO; full i18n remains a follow-up.
3. **Stage 3 — Payment system code (build now, activate at launch).**
   Entitlements model, plan-limit enforcement, provider-agnostic checkout
   adapter behind env flags (test mode only), billing webhook handling, and an
   invoices/receipts data model. Inert until env is configured. **Complete**
   (2026-12-25, test-mode; see `stage-3-report.md`). Live billing is not
   reachable by env alone and waits for the Stage 4 decision.
4. **Stage 4 — LAST.** Live deployment, domain, publish, monetisation
   activation, brand and backlinks.

After Stage 1 we re-audit the gaps and report before starting Stage 2.

## Phase 3 — Advanced processing (mostly shipped)

Shipped:

- Batch processing endpoint with per-file status, failure isolation and a ZIP archive of results
- OCR preprocessing: grayscale, percentile contrast stretch, Otsu binarisation, upscaling and projection-profile deskew, with measured statistics returned
- Autonomous OCR pipeline: per-page script and orientation detection (Tesseract OSD), automatic language selection, quality-aware preprocessing with an unprocessed second opinion when enhancement hurts the scan, alternate-orientation retry for low-confidence pages, paragraph/line/word structure extraction, and junk embedded-text detection so symbol-only text layers are cleaned or re-OCR'd
- Searchable PDF export: page image plus an invisible positioned text layer using an embedded Unicode shaping font (covers Arabic, Urdu, Cyrillic and other non-Latin scripts), original pages kept pixel-identical, plus editable Word (.docx with RTL support), HTML, Markdown, JSON, plain text, and table-aware Excel (.xlsx) and CSV exports
- Optional AI vision escalation: low-confidence pages can be sent to any OpenAI-compatible vision model (bring-your-own-key), with automatic fallback to the local Tesseract result when no provider is configured or the call fails, Markdown-table parsing into XLSX/CSV, and clear per-page engine labels
- Content-preserving Word output: PDF → Word keeps text editable with real bold/italic/underline/colour runs, font families and superscript/subscript, rebuilds centred, right-aligned and justified paragraphs from measured geometry, places logos, stamps and signatures as floating anchored images at their page positions (bitmaps decoded losslessly from the source image stream) in dedicated left-to-right paragraphs so Word and LibreOffice do not mirror the page-relative offsets inside bidirectional text, preserves measured baseline pitch and real block gaps (an exact line rule for single-size paragraphs, unclamped space-after), fits each line to the measured text width so a wider substitute font cannot wrap a company name (headers also reserve their source indent so the English name stays clear of the logo), budgets each page against its usable height and compresses block spacing/line height so a longer letter still comes out with the same number of pages while keeping the sign-off and footer together, reproduces wide letterhead divider rules as coloured paragraph borders sampled from the rendered page, rebuilds only ruled/aligned tables as real Word tables (so bilingual footers stay paragraphs), keeps LTR footer tokens (email, phone, fax) spaced from the surrounding Arabic words, and includes scanned pages as page images; OCR Word embeds the scanned page image next to the editable text
- Arabic/Urdu text normalisation: PDFs that store Arabic in visual glyph order (presentation forms) are converted back to logical reading order, RTL table cells built from word boxes are re-ordered, and incomplete or wrong font ToUnicode tables have their digit mappings repaired from the embedded TrueType cmap, so copied and exported text reads correctly
- Mixed Arabic/English document analysis: per-line direction (RTL, LTR, bidi or neutral) where weak Arabic-Indic digits never flip a line, Arabic-Indic and Extended Arabic-Indic numeral normalisation, and geometric/colour classification of embedded images into logo, stamp, signature or figure (surfaced as Word alt text)
- Layout-preserving PDF translation: the translator rewrites each extracted line in place, covering only the source text band so pages, images, rules and margins stay untouched, shrinks a longer translation to the measured line width, and renders Arabic with contextual joining and right-to-left order (lam-alef ligatures, Urdu/Persian forms) while keeping embedded Latin words and digits left-to-right; scanned PDFs are rejected with a run-OCR-first message
- OCR benchmark and engine-comparison harness (`bun run benchmark:ocr <folder>`) with `--lang`, `--quality`, `--ai` and `--compare` flags: it runs each labelled sample (`<name>.txt` ground truth) through the local Tesseract engine, the auto-escalation pipeline and forced vision, then reports per-sample character error rate, confidence and timing plus a means summary per engine; without an AI provider `--compare` falls back to local only, and `--json out.json` writes the full machine-readable report
- Spreadsheet analysis: column typing, numeric statistics, missing values, duplicate rows, z-score anomalies and time-series detection, with a JSON export
- Document generation studio: structured brief to DOCX, XLSX, PPTX or PDF, with corporate/minimal/mono themes applied to headings, tables and charts, an optional table of contents (Word TOC field, PowerPoint contents slide, PDF contents list, Excel Contents sheet), and bar/line/pie charts (PowerPoint native charts; Word and PDF drawn as embedded images; Excel data sheet)
- Custom extraction templates: named field schemas saved in the browser and selectable in the extract-fields tool
- Table extraction with confidence scoring: every table reports a blended score from ruling-line support, column alignment, row-pitch continuity and page-width coverage, plus the method that found it; when an AI provider is connected, low-confidence tables get a guarded second pass that can re-balance cells but is rejected unless it preserves the exact multiset of source words and numbers, so values can never be invented or lost
- Stamp and signature detection on OCR-only scans: pages that are a single raster (no embedded image objects) are analysed for saturated ink (stamps) and isolated wide dark marks in the lower page (signatures), with recognised word boxes used to reject printed text rows; normalised boxes and confidence values are returned per page and in the JSON export
- RTL/LTR layout arbitration for edited output: rewritten text (translated or edited lines) is laid out from its own strong-letter vote rather than the source, so an English→Arabic rewrite right-aligns while a Latin-majority mixed line stays left-aligned even when it contains Arabic words; lines are grouped into paragraphs and the block's combined vote decides alignment so a short mixed line cannot invert the whole block, a centred heading keeps its centre, and an Arabic→English rewrite flips the source's right alignment back to left; direction and centring counts are reported in the translation stats

Still to build:

- Self-hosted/GPU document-VLM worker (Oracle Cloud) for offline, high-volume vision OCR, keeping the API-provider tier as the zero-hardware default

## Phase 3B — CV, resume and career intelligence (shipped)

Blueprint Module 16 (Section 18) is live:

- Structured CV builder with per-section editing, reordering and a live paginated HTML preview
- Nine templates across seven categories (ATS-safe, minimal, modern, technical, academic, executive, creative), with print-ready rendering
- Export to PDF, DOCX and standalone HTML from every template
- Import from PDF, DOCX or plain text: deterministic section/contact/date parsing that never fabricates content, with a clear "run OCR first" path for scanned PDFs
- Deterministic CV analysis: structure, clarity, evidence and consistency findings, an eight-item checklist and an overall score with no AI key required
- Job-description matcher: requirement extraction, evidence snippets from the user's own CV, keyword coverage and a requirement-by-requirement score
- Optional AI assist (bullet rewrite, CV tailoring, cover-letter draft) with strict "never invent qualifications, employers, dates, metrics or achievements" instructions and clearly labelled suggestions that require explicit user approval before replacing content
- Signed-in CV version storage (`cvs` table) with list, load, rename/update and delete, scoped to the session user
- Version manager at `/cv/versions`: open, duplicate into a new tailored copy, or delete saved CVs
- Interview preparation: practice prompts built from the job description, the CV's own evidence and the gaps between them, with an explicit "not a prediction" disclaimer
- Application pack export: a tailored CV and its drafted cover letter are bundled into one ZIP download, with both as PDF or Word plus a plain-text copy of the letter for online forms; if the letter cannot be rendered in the chosen format the pack still succeeds with the text copy and a warning
- Application email and follow-up letter generators: deterministic, provider-free drafts assembled only from CV facts, reusing quantified achievements verbatim; the follow-up only mentions an interview when a date is supplied, and every draft carries notes about the role, recipient and any missing evidence so nothing is invented
- Country packs with reviewed regional conventions: seventeen markets (plus a neutral default) describe whether a photo and personal details are expected, common, optional or usually omitted, and the chosen pack sets the export paper size automatically (A4 or US Letter) across the PDF, Word and print-HTML outputs and cover letters; the builder shows the guidance inline and the template library lists every pack
- Dedicated routes: `/cv`, `/cv/builder`, `/cv/templates`, `/cv/import`, `/cv/intelligence`, `/cv/job-match`, `/cv/cover-letter`, `/cv/outreach`, `/cv/versions`

Still to build in this pillar:

- Premium template gating and fair-use limits once billing and entitlements exist
- Retention controls and a documented deletion schedule for stored CVs, beyond the current per-version delete

## Phase 4 — Accounts and workspaces (partly shipped)

Shipped:

- Better Auth sign-up and sign-in with email and password, session cookies, and a centred sign-in page
- Neon PostgreSQL with Drizzle ORM and versioned migrations (`bun run db:generate`, `bun run db:migrate`)
- Synced document library: every job you run is recorded against your account, with list, get, rename and delete
- Account menu in the site header, plus account and security settings pages
- Every library read and write is scoped to the session user on the server; signed-out requests get 401

Still to build:

- OAuth social providers (Google, GitHub)
- Shared workspaces, folders, tags and version history
- Usage tracking, quotas and retention controls
- Object storage for originals, with a documented deletion schedule
- Email verification and password reset (needs an email provider)

## Phase 5 — Automation (backend and console shipped)

Shipped:

- Workflow definitions and runs in PostgreSQL, with `/api/workflows` CRUD and run history
- API keys (`/api/api-keys`) and the first `/api/v1/convert` and `/api/v1/documents` endpoints
- Signed webhook endpoints with delivery logs (`/api/webhooks`, `/api/webhooks/deliveries`)
- Authenticated Automations console at `/automations`, now mounted and linked from the site header

Still to build:

- Workflow builder UI: trigger (upload, schedule, webhook) → steps (classify, extract, validate, export, notify)
- Approval queues and human-in-the-loop review
- Scheduled processing and failure recovery with retries
- Public API rate limits, usage dashboard and OpenAPI docs

## Phase 6 — Commercialisation

- Razorpay subscriptions: Free, Pro, Business
- Plan entitlements enforced server-side (file size, daily jobs, AI credits)
- Billing dashboard, invoices, cancellation and refund handling
- Support tooling and status page

## Phase 7 — Enterprise and scale

- Organisation accounts, roles, team permissions, SSO
- Isolation and encryption guarantees, security event monitoring
- High-volume processing and dedicated worker infrastructure
- Native integrations: Google Drive, Dropbox, OneDrive, Slack, CRM and accounting systems
- Compliance programme (DPA, retention policies, incident response)

## Explicitly out of scope until validated

Digital signatures with certificate chains, autonomous document agents, and
any claim of legal, medical or financial decision-making.

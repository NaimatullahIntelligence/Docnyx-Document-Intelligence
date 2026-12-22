# DOCNYX Roadmap — Phases 3 to 7

Phase 0–2 (foundation, MVP utilities, document intelligence) are implemented. This
document records what remains, in the order the blueprint prioritises it.

## Phase 3 — Advanced processing (mostly shipped)

Shipped:

- Batch processing endpoint with per-file status, failure isolation and a ZIP archive of results
- OCR preprocessing: grayscale, percentile contrast stretch, Otsu binarisation and projection-profile deskew, with measured statistics returned
- Searchable PDF export: page image plus an invisible positioned text layer, plus plain-text OCR export
- Spreadsheet analysis: column typing, numeric statistics, missing values, duplicate rows, z-score anomalies and time-series detection, with a JSON export
- Document generation studio: structured brief to DOCX, XLSX, PPTX or PDF
- Custom extraction templates: named field schemas saved in the browser and selectable in the extract-fields tool

Still to build:

- Table reconstruction upgraded from layout heuristics to a model-assisted pass with confidence scoring
- Translation export that preserves the original page layout (PDF in, translated PDF out)
- Arabic-English mixed document pipelines: RTL layout detection, Arabic numerals, stamp and signature detection
- Generation themes, table of contents and chart generation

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
- Dedicated routes: `/cv`, `/cv/builder`, `/cv/templates`, `/cv/import`, `/cv/intelligence`, `/cv/job-match`, `/cv/cover-letter`, `/cv/versions`

Still to build in this pillar:

- Country packs with reviewed regional conventions (paper size, photo and personal-detail norms)
- Application pack export (tailored CV plus cover letter in one download)
- Application email and follow-up letter generators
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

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

## Phase 5 — Automation

- Workflow builder: trigger (upload, schedule, webhook) → steps (classify, extract, validate, export, notify)
- Approval queues and human-in-the-loop review
- Signed, retryable webhooks with delivery logs
- Public API: API keys, rate limits, usage dashboard, OpenAPI docs
- Scheduled processing and failure recovery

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

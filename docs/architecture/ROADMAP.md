# DOCNYX Roadmap — Phases 3 to 7

Phase 0–2 (foundation, MVP utilities, document intelligence) are implemented. This
document records what remains, in the order the blueprint prioritises it.

## Phase 3 — Advanced processing

- Batch processing queue with progress reporting for many files at once
- OCR quality improvements: deskew, denoise, orientation detection, page segmentation
- Arabic-English mixed document pipelines: RTL layout detection, Arabic numerals, stamp and signature detection
- Table reconstruction upgraded from layout heuristics to a model-assisted pass with confidence scoring
- Translation export that preserves the original page layout (PDF in, translated PDF out)
- Custom extraction templates with a schema editor
- Advanced document generation: templates, themes, table of contents, chart generation

## Phase 4 — Accounts and workspaces

- Better Auth sign-in with email and OAuth providers
- Neon Postgres + Drizzle for documents, jobs, conversations and audit logs
- Synced document library with server-side search
- Shared workspaces, folders, tags and version history
- Usage tracking, quotas and retention controls
- Object storage for originals, with a documented deletion schedule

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

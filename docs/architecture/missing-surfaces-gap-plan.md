# Missing Surfaces Gap Closure Plan (Stage 5W)

**Product:** DOCNYX — Documents Intelligence (Documents OS)
**Date:** 2026-12-25
**Scope:** plan only. No feature is promised or invented here; copy for every
surface below already exists in the i18n dictionary (1121 keys EN+AR,
1273-key master index covered by content). This plan says, per surface:
production priority, existing backend/API support, what frontend wiring
alone can build, and what needs the owner's decision.

## What exists today (verified in repo)

- Routes: home, tools + tool detail, OS workspace, chat, CV suite
  (builder/templates/versions/import/intelligence/job-match/cover-letter/
  outreach), guides, library, pricing, privacy, auth, automations,
  settings (better-auth-ui) + settings/billing, offline.
- APIs: documents (list/create/delete, get/patch by id), convert, OCR, OS,
  chat, CV (parse/analyze/export/versions/match/rewrite/interview/pack/
  outreach/ai), billing checkout + webhook (test-mode, inert), api-keys,
  webhooks + deliveries, workflows + run, spreadsheets, generate,
  intelligence, health, status, v1 convert/documents.
- Schema: auth tables, documents (name/tool/size/pages/status/note/
  preview), CV, automations, billing (subscriptions, usage counters,
  billing events, invoices; migrations 0003-0005 generated, not applied).

## Priority 1 — production-essential, frontend wiring only

These can be built now with existing APIs and dictionary copy. No schema
change, no migration, no owner decision beyond scheduling.

| Surface | Backend support | Frontend-only build |
| --- | --- | --- |
| Document detail | `GET/PATCH /api/documents/[id]` exists | Detail page: metadata, preview, rename (PATCH), delete; `documentDetail.*` keys ready |
| Invoice detail | Invoices model + render (3D), billing page lists them | Detail view from billing page; `invoiceDetail.*` keys ready |
| Print | None needed | `window.print()` + print stylesheet on document/CV views; `print.*` keys ready |
| Upload queue | Convert/OS endpoints accept files today | Client-side queue state (pending/processing/done/failed) around existing uploads; `uploadQueue.*` keys ready |
| Drag-and-drop | Upload endpoints exist | Shared dropzone component used by library/OS/tools; `dragdrop.*` keys ready |
| Export menu | Convert/CV export endpoints exist | Shared export component (format + size labels); `export.*`/`filetype.*` keys ready |
| Appearance | Theme provider already in layout | Settings section for theme/direction; `appearance.*` keys ready |
| Account | better-auth-ui settings route exists | Wire `account.*` copy around existing account actions (profile, sessions, delete flow copy) |
| Checkout (test-mode) | `/api/billing/checkout` + webhook exist, test adapter only | Dedicated checkout step in front of the existing test adapter; `checkout.*` keys ready. Real payment still gated (see below) |

## Priority 2 — valuable, needs a small backend addition

| Surface | Gap | What it needs |
| --- | --- | --- |
| Archive | `documents.status` is free text; no archived semantics | Owner decision on retention/trash policy (copy is draft: `archive.*`); then status values + library filter, likely no migration |
| Undo delete | Delete is hard delete today | Soft-delete column + restore endpoint = schema change + migration (owner go-ahead, checklist applies); `undo.*` keys ready |
| Feedback | No endpoint or storage | Decision: store in DB, email, or third-party (zero-budget constraint); then small endpoint + form; `feedback.*` keys ready |
| Support | No endpoint or inbox | Decision: support email vs in-app form vs docs-only; `support.*` keys ready either way |
| Duplicate document | Create endpoint exists; no copy semantics for stored preview | Small server copy action reusing documents table; `duplicate.*` keys ready |

## Priority 3 — draft copy, owner decision required before any build

Copy exists as draft/placeholder and must stay unpublished until decided:

- **Share** (`share.*`): needs sharing model (link vs invite, expiry,
  permissions), schema + migration, abuse/privacy review.
- **Document versions** (`versions.*`): CV versions exist; document
  versioning needs storage model + retention decision.
- **Data export** (`data_export` copy): needs scope decision (what data,
  format) and a generation endpoint; privacy-policy wording is placeholder.
- **Import** (`import.*`) and **tags** (`tags.*`): product-scope decisions
  (sources to import from; tagging model) before schema work.
- **Notifications / data-deletion policy** sections: placeholder copy;
  policy text is the owner's, not engineering's.

## Decisions only the owner can make (unchanged)

Plan names/prices, payment provider + currency (checkout stays test-mode
and inert until then), production Neon project, Stage 4 activation
(deployment/domain/publish/monetisation, last), ESLint 9 pin, xlsx route,
plus the Priority 2/3 items above. Nothing in this plan assumes any of
them.

## Suggested order when build resumes

1. Document detail + invoice detail (existing APIs, highest user value).
2. Shared dropzone + upload queue + export menu (one component pass,
   reused everywhere).
3. Print stylesheet, appearance section, account copy wiring.
4. Test-mode checkout step (still inert; no live charges).
5. Priority 2 items after their decisions; Priority 3 only on explicit
   go-ahead.

## Locks

Oracle excluded. Billing test-mode and inert; no live keys or charges.
No production migration applied. Zero budget / free tiers only.
Film paused by order. Exact name: DOCNYX — Documents Intelligence
(Documents OS); the product is the whole Documents OS, not only a converter.

# Stage 2 final report

Status: **Stage 2 complete (2A–2D).** Stage 3 has not been started. This report
is the re-audit the staged plan requires before moving on.

## What shipped

| Commit | Scope |
|---|---|
| `ab7eff3` | 2A + 2B: CV guide library, guide pages, contextual interlinking, guide/tool/country structured data |
| `ed679d5` | 2C: unified Document OS workspace, deterministic intake/classify/fields/action pipeline, `/api/os` |
| `038e506` | 2D: Arabic-first bilingual shell, RTL audit, Arabic SEO metadata |

A checkpoint commit (`4999cc5`, empty) was created by the environment between
Stage 1 and Stage 2 and carries no code changes.

Evidence lives in:

- `src/lib/guides/cv-guides.ts`, `src/app/guides/…`, `scripts/guides-smoke.ts`
- `src/lib/os/classify.ts`, `src/app/api/os/route.ts`, `src/components/document-os/…`, `scripts/os-smoke.ts`
- `src/lib/i18n/strings.ts`, `src/components/i18n/text.tsx`, `scripts/i18n-smoke.ts`

## 2A — Internal links and structured data

Shipped:

- Country template pages now link to their market's CV guide and order “other
  country templates” by relevance (same region first) instead of a raw slice.
- Tool pages gained a contextual “Working on a CV?” block linking templates, the
  builder and the guides hub. Tools hub now emits `ItemList` in addition to its
  breadcrumb.
- Guide pages emit `Article`, `BreadcrumbList` and `FAQPage` JSON-LD; the guides
  hub emits `ItemList`. New `articleSchema` and `itemListSchema` helpers are in
  `src/lib/structured-data.ts`.
- `PUBLIC_PAGES` (and therefore the sitemap) now includes `/guides`, `/os` and
  every guide path. Path uniqueness is asserted by `smoke:guides`.

Honest limits: not every tool page has a FAQ block or `HowTo`; the tool→CV block
is generic rather than per-tool. No backlink/outbound-link campaign was done.

## 2B — CV guides library

- 16 markets: SA, QA, AE, KW, OM, BH, PK, IN, BD, NP, LK, GB, DE, FR, PH, EG.
  Each guide is generated from the same country pack and country template the
  builder uses, so paper size, photo rule, personal fields, length and ATS note
  cannot drift from the product.
- All 16 markets have a matching country template; guide pages link to it and to
  the builder with the country preselected.
- All six Gulf guides ship a full Arabic section (title, intro, sections, FAQs).
- No statistics, salary figures or legal claims are stored: pages are guidance,
  and a “guidance, not legal advice” note is rendered.

Honest limits: guides are single-language routes with an inline Arabic block for
the Gulf; there is no separate `/ar/guides/...` URL, so there is no `ar` hreflang
for guides. EG has Arabic FAQs in the English guide but no full Arabic block.

## 2C — Annual flagship: Document OS

- New `/os` workspace with multi-file intake (8 files, 25 MB each), a visible
  pipeline (intake → text extraction → classification → fields → actions) and a
  persistent in-page working file per document.
- `/api/os` deterministically extracts text from PDF (native text layer), DOCX,
  TXT/MD/CSV/JSON and XLSX (sheet/column summary), flags scanned PDFs and images
  as needing OCR, then classifies the document type (invoice, receipt, CV,
  contract, identity, bank statement, report, spreadsheet, letter, notes,
  unknown), extracts fields (email, phone, IBAN, dates, amounts, reference and
  tax numbers) and plans actions.
- Deterministic-first: classification, fields and planning never call an AI
  provider. Actions are explicit user choices. OCR runs with `aiMode: "off"`,
  and the OCR searchable PDF becomes the working file so conversion, table
  extraction and summarization do not require a re-upload.
- Summarize/extract-tables/extract-fields reuse `/api/intelligence` (extractive
  fallback when no AI provider is connected). Convert to Word/PDF reuses
  `/api/convert`. “Turn into an editable CV” parses with `/api/cv/parse` and, for
  signed-in users, saves a real version with `/api/cv/versions`, opening the
  builder by id.
- Completed jobs are written to the browser library and, when signed in, to
  `/api/documents`.

Honest limits:

- XLSX analysis returns sheet/column structure, not full cell text, so field
  extraction on workbooks is limited.
- Classification is keyword/filename scoring; ambiguous files fall back to
  “unknown” with generic actions rather than guessing.
- Chat is offered as a link, not bridged with the current file automatically.
- If a signed-out user chooses “Turn into an editable CV”, the draft is not
  persisted (no `cvId`); they must import via the builder. A sign-in prompt for
  that path would be a small follow-up.
- Pipeline state is in memory for the tab; a refresh loses the workspace (no
  server-side session persistence).

## 2D — Arabic-first bilingual wedge

- Lightweight bilingual dictionary (`src/lib/i18n/strings.ts`, 53 keys) and a
  `<T>`/`useT` layer. Language follows the existing direction preference
  (`rtl` = Arabic) and persists through the current localStorage mechanism.
- Localised surfaces: header, mobile nav, footer, home hero + primary section
  headings, tools hub, guides hub, OS header, CV hub and builder header.
- RTL audit of app/component classes found no physical `ml-/mr-/pl-/pr-/left-/
  right-/space-x-` utilities on localised surfaces outside intentionally
  RTL sections; directional arrows already use `rtl:rotate-180`, and the new
  components follow the same convention.
- Arabic SEO metadata added for `/guides` and `/os` (title, description and
  Arabic keywords) alongside the existing Arabic home/CV/OCR/PDF-to-Word
  entries.

Honest limits: this is a shell-level wedge, not full i18n. Long-form product
copy, feature/use-case cards, tool names and the CV builder internals remain
English. Server-rendered content is English until hydration flips to Arabic, so
Arabic users can see a brief English flash; a cookie-based locale would fix that
and is a medium follow-up.

## Verification (what was actually run)

- `NODE_OPTIONS=--max-old-space-size=1024 ./node_modules/.bin/tsc --noEmit` —
  clean after each chunk.
- `bun run smoke:guides` — 16 guides, 6 Arabic, 16 with templates, 16 SEO
  entries, 90 sitemap pages, no duplicate paths.
- `bun run smoke:os` — 8 documents classified, invoice fields extracted,
  13 suggestions across 4 samples; OCR-first ordering and endpoint/op validity
  asserted.
- `bun run smoke:i18n` — 53 keys present and non-empty in both languages, core
  surface keys covered.
- `bun run smoke:cv` — still green after the CV/schema changes (33 packs, 28
  required templates, photo/paper checks).
- `/api/os` route invoked directly with the synthetic samples:
  `docnyx-sample-invoice-ar.pdf` → 200, 1 page, `needsOcr: true`, Invoice (63%),
  OCR suggested first; `docnyx-sample-letter-bilingual.pdf` → 200, text layer
  extracted, Letter.

Not run / not verified: `next build` (too heavy for this sandbox), any browser or
visual check (including Arabic/RTL screenshots), authenticated `/api/documents`
or `/api/cv/versions` round-trips, and live HTTP calls to `/api/ocr`,
`/api/convert` or `/api/intelligence`.

## Re-audit — remaining gaps after Stage 2

Big:

- **Chat is not part of the OS flow.** The workspace can convert, OCR, summarize
  and extract, but “ask questions” still opens `/chat` and re-uploads. Bridging
  the working file (or an OCR text layer) into chat is the clearest next win.
- **Full i18n and Arabic URLs.** Only chrome is translated. Arabic guide/template
  routes and a cookie-based server locale are needed for genuine Arabic SEO.
- **Payments/entitlements (Stage 3).** OS actions are all free and unlimited
  apart from the existing rate limits; plan limits are not enforced yet.

Small:

- Sign-in prompt for the signed-out CV action; persist OS pipeline across refresh.
- XLSX full-text extraction and per-tool FAQ schema.
- More guide markets and full Arabic blocks for EG and South Asia.

Per the locked plan, Stage 3 (payment system code, inert behind env flags) is
next. Nothing for Stage 3 has been started.

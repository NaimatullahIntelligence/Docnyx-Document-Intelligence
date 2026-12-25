# User journey copy map — DOCNYX — Documents Intelligence (Documents OS)

Every step of the user journey against the existing keys, so Chaandni
misses no step at integration. This is a map only: no new copy, no new
claim, no feature confirmed. Status counts are per step and not additive,
because a namespace can serve two steps. Master index today: 2504 keys,
897 final, 267 placeholder, 1340 draft; merge set v8 is 879 final with
18 pricing keys held.

## Step 1 — Discover: landing and arrival

Namespaces: `landing.*`, `seo.*`, `social.*`, `nav.*`, `about.*`,
`product_definition.*`, `access.*`, `aria.*`
Status: 111 final, 16 placeholder, 3 draft.

- Hero, features, how it works, final call to action, footer, and the
  approved definition and access-after-approval lines are final.
- Gap flags: the 3 draft keys are the about/terms/privacy footer links,
  held behind the Wave 4 legal gate. Pricing navigation words exist but
  sit in the 18-key pricing hold; no pricing surface ships until Wave 5.
  No product link exists yet by lock, so calls to action must not point
  at an invented address.

## Step 2 — Sign up and verify

Namespaces: `auth.*`, `form.*`, `validation.*`, `email.*`, `session.*`,
`account.*`
Status: 72 final, 29 placeholder, 11 draft.

- Sign-in, create-account, forgot/reset, verify-email states, security-safe
  errors, session timeout, and account page are final.
- Gap flags: all 20 `email.*` keys are placeholder, waiting on Wave 2
  sender identity and link destinations, and Wave 1 link expiry.
  Password minimum length is a Wave 1 placeholder. Terms/privacy agree
  line waits on Wave 4 legal pages. Delete-account and signed-in-elsewhere copy are draft
  behind the same gate.

## Step 3 — Upload

Namespaces: `workspace.*` (upload parts), `upload_queue.*`, `dragdrop.*`,
`filetype.*`, `message.*`, `status.*`, `toast.*`
Status: 95 final, 36 placeholder, 0 draft.

- Dropzone, queue states, per-file progress, drag and drop with keyboard
  alternative, file-type labels, and result toasts are final; runtime
  filenames, counts, and states wire per the wiring spec.
- Gap flags: maximum file size and supported formats are Wave 1
  placeholders in the dropzone and error strings; the copy must not list
  a format or size before that decision.

## Step 4 — Convert and build a CV

Namespaces: `converter.*`, `cv.*`, `cv_preview.*`, `export.*`, `print.*`,
`duplicate.*`, `document_detail.*`
Status: 161 final, 36 placeholder, 0 draft.

- Converter flow end to end (upload, progress with announcements, success,
  failure states, check-your-file guidance), all 55 CV Builder keys, CV
  preview/export, print view, duplicate, and document detail are final.
- Gap flags: placeholders are runtime values (filename, percent, format,
  size) plus the Wave 1 size/format values and Wave 3 print/export format
  choices. OCR appears nowhere in this step as a capability; its two FAQ
  keys stay draft until the OCR fact is answered.

## Step 5 — Workspace and everyday use

Namespaces: `dashboard.*`, `search.*`, `pagination.*`, `bulk.*`,
`recent.*`, `checklist.*`, `undo.*`, `unsaved.*`, `relative_time.*`,
`guides.*`, `guide_article.*`, `feedback.*`, `shortcuts.*`,
`appearance.*`, `language_region.*`, `accessibility.*`
Status: 236 final, 85 placeholder, 0 draft.

- Dashboard, search, pagination, bulk actions, recent items, onboarding
  checklist, undo, unsaved-changes, relative time, guides and guide
  articles, and guide feedback are final.
- Gap flags: placeholders are mostly runtime values (names, counts,
  dates, queries) wired per spec; the decision placeholders are Wave 3
  product options (real shortcut combinations, theme, region, text size)
  and the undo window and unsaved-work behaviour behind Wave 4.
  Draft workspace features (folders, tags, favorites, comments, versions,
  archive) are not in this step's counts and ship only if marked ships in
  the draft-groups brief.

## Step 6 — Billing in test mode

Namespaces: `pricing.*`, `checkout.*`, `billing.*`, `billing_history.*`,
`invoice.*`, `invoice_detail.*`
Status: 90 final, 44 placeholder, 4 draft.

- Checkout flow, invoice and billing-history surfaces, and test-mode
  wording on every billing surface are final; nothing charges for real.
- Gap flags: this whole step is gated. The 18 pricing-hold keys stay out
  of the merge set, plan names/prices/limits/benefits and the payment
  provider are Wave 5 placeholders, and leaving test mode is a separate
  explicit decision. Receipt email keys release here, not in Wave 2. The 4 draft
  keys are the most-popular badge and payment-method management.

## Step 7 — Support and recovery

Namespaces: `support.*`, `faq.*`, `system.*`, `feedback.*`
Status: 67 final, 14 placeholder, 2 draft.

- Support page and form, FAQ, error/system pages (404, 500, offline,
  maintenance, access denied), and helpfulness feedback are final.
- Gap flags: support email and response-time wording are Wave 2
  placeholders; maintenance window practice is decided there too. The
  2 draft keys are the OCR FAQ pair. Support tickets are draft structure
  and ship only if that surface is marked ships.

## Reading the map at integration

- Merge v8 (879) covers the final keys of every step except the 18 held
  pricing keys. Placeholder keys join step by step as Waves 1–5 answer;
  runtime placeholders wire with the merge itself.
- A step with zero draft keys is not a promise that every feature in it
  exists; it means the copy for the confirmed surface is complete.
  Draft skeletons (1340) sit outside this journey until their surface is
  marked ships with real content or behaviour verified.
- Counts unchanged by this map: merge v8 879, pricing hold 18,
  placeholder 267, draft 1340.

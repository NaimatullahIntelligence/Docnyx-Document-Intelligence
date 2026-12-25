# Remaining Hardcoded Strings Audit (Stage 5R)

Date: 2026-12-25. Product: **DOCNYX — Documents Intelligence
(Documents OS)**. Dictionary: 949 keys EN+AR, full 1045 index
covered. No Arabic copy invented in this audit.

## Wired now

- `/os` "CV guides" button → existing `nav.guides` key.

## Remaining hardcoded English (need Ashu keys before wiring)

- 30 hardcoded `aria-label` values across components, including:
  command palette ("Open command palette"), primary/mobile nav,
  breadcrumb, pagination previous/next, sidebar toggle, spinner
  ("Loading" — `aria.loading` exists but Spinner is a server
  component and `useT()` is client-only, so this needs a small
  component change with the key), install prompt, CV photo editor
  controls (zoom/brightness/contrast), automations step removal,
  library filter, recent tools.
- Visible strings: "Back home" (error + not-found), "Browse all
  tools" (`/os`), pipeline explainer copy on `/os`, FAQ copy on
  several tool pages. No matching dictionary keys yet.

## Rule kept

Wire only where a dictionary key already exists with the same
meaning; everything else waits for Ashu copy. Draft/placeholder
copy stays unpublished until its gate.

## Verified

Typecheck, full smokes (i18n 949 keys, contract), and `next build`
re-run green for this chunk.

## Re-audit 2026-12-25 (Stage 6M, after Priority 1 surfaces)

Wired now from existing dictionary keys, no Arabic invented:

- Billing actions: Upgrade/Downgrade/Cancel plan buttons
  (`billing.upgrade/downgrade/cancel`).
- Settings heading (`settings.title`).
- Account menu "My documents" (`nav.library`); header Sign in /
  Create account were wired in 6F (`account.signIn/signUp`).
- Priority 1 surfaces (5X–6G) and duplicate (6I) were built
  dictionary-first; their remaining hardcoded text is limited
  to metadata titles and the TEST MODE badge (intentional).

Still hardcoded, awaiting Ashu keys from the growing index
(30 aria-labels were completed by Ashu; wiring follows the
reconcile of the latest files):

- 29 `aria-label` attributes outside the auth components
  (automations, command palette, CV gallery/builder/intelligence,
  photo editor, document generator, install prompt, library
  filter, mobile nav, breadcrumb, recent tools, primary nav,
  tool workspace reset, pagination, sidebar, CV outreach).
- Documents OS explainer/pipeline copy and tool FAQ text
  (documented in the 5R audit, unchanged).
- better-auth-ui internal strings (library-owned).

No string was force-fit to a key with different meaning.

## Re-audit 2026-12-25 (Stage 6X, confirmation pass)

Re-checked the Priority 1 surfaces and duplicate after the
top-6 locks: no visible hardcoded English text remains in the
new components apart from metadata titles and the intentional
TEST MODE badge. The 29 hardcoded aria-labels, Documents OS
explainer/pipeline copy, tool FAQ text and better-auth-ui
internals are unchanged and still await Ashu keys from the
latest index (2224 announced); wiring follows the reconcile.
No Arabic invented, no string force-fit.

## Confirmation re-audit (Stage 8E)

After settings hub (7Z) and claims fix (8A): pricing
price/period strings are now neutral placeholders, no
new visible hardcoded English added. Hardcoded
aria-label count 31 total in src (29 catalogued 6M
outside auth + auth internals), awaiting Ashu keys in
2269 index; no Arabic invented, no force-fit.


## Stage 9L confirmation re-audit (2026-12-25)

Auth-ui wiring (9H) added dictionary-key localization overrides, no new visible hardcoded English. Static aria-labels remain 25 awaiting keys. Auth-ui remaining 116 documented in auth-ui-strings-audit.md. No copy invented.

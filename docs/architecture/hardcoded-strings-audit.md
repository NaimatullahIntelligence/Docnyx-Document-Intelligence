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

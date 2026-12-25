# New Sections Wiring Audit (Stage 5U)

Date: 2026-12-25. Product: **DOCNYX — Documents Intelligence
(Documents OS)**. Dictionary: 1121 keys EN+AR (1273 index fully
covered). No Arabic copy invented.

## Wired now

- Keyboard shortcuts dialog: heading → `shortcuts.heading`,
  dialog aria-label → `shortcuts.ariaDialog`. The dialog
  description and per-shortcut action labels stay hardcoded —
  their wording differs from the dictionary keys, so they wait
  for matching Ashu copy rather than being force-fitted.

## Surfaces checked, keys ready, no surface yet

- `dragdrop.*` — dropzones exist inside tool/OS components but
  their visible copy is tool-specific; generic dragdrop keys
  wire in when a shared dropzone component is extracted.
- `invoiceDetail.*` — no invoice detail page yet (billing page
  lists invoices); keys ready, test-mode note included.
- `guideArticle.*` — guides render through the CV guides routes
  with existing `guides.*` keys; no separate article TOC surface.
- `checklist.*` — no onboarding checklist surface yet.
- `export.*` / `filetype.*` — export buttons are tool-specific
  today; generic keys ready for a shared export component.
- `appearance.*` — theme toggle exists in the header; no
  appearance settings page yet (`src/app/settings/` has billing
  only).

## Verified

Typecheck, full smokes (i18n 1121 keys, contract), and
`next build` re-run green for this chunk.

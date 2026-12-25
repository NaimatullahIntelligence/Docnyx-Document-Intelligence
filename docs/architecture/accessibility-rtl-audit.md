# Accessibility + RTL Audit (Stage 4O)

Date: 2026-12-25. Static audit of `src/app` and `src/components`
(no browser/visual run — that remains not-run).

## Findings

### RTL layout — good

- Zero physical spacing classes (`ml/mr/pl/pr`, `text-left/right`) in
  app/components; layout uses logical properties (`ms/me/ps/pe`,
  `start/end`) throughout, so Arabic RTL mirrors correctly.
- Mobile nav sheet side flips with direction (`rtl ? left : right`).
- Directional icons use `rtl:rotate-180` where they imply forward.

### Keyboard + focus — good

- 153 `focus-visible` usages; interactive primitives pair
  `outline-none` with ring styles (button, input, textarea, tabs).
- Skip-to-content link exists and is focus-revealed; this chunk moved
  it inside the direction provider and wired it to
  `aria.skip_to_content` so it reads in Arabic too.
- Command palette is keyboard-driven (existing behavior, untouched).

### Aria labels — partially wired, remainder documented

- Dictionary holds 20 `aria.*` keys (EN+AR). This chunk wired the
  mobile-nav trigger to `aria.open_menu`.
- Still hardcoded English (documented, not silently claimed fixed):
  command palette labels ("Open command palette", "Search DOCNYX"),
  primary nav `aria-label="Primary"` (server component; needs a small
  client wrapper or a new key), breadcrumb/pagination labels in UI
  primitives, and assorted tool-specific labels (Zoom, Remove step,
  Search country templates, etc.). These need matching dictionary keys
  before wiring; inventing Arabic copy here would bypass Ashu's copy
  process.
- No unconfirmed promises added; placeholders untouched.

## Changed in this chunk

- `src/app/layout.tsx`: skip link inside providers, dictionary text.
- `src/components/mobile-nav.tsx`: trigger aria-label from dictionary.

## Verified

Typecheck, full smokes (i18n 483 keys), and `next build` re-run green
for this chunk. Browser/screen-reader verification remains not-run.

## Re-audit 2026-12-25 (Stage 6Q, after Priority 1 surfaces)

Checked the surfaces added since the first audit (document
detail, invoice detail, print, upload queue, shared dropzone,
export menu, appearance, account, test-mode checkout,
duplicate):

- Zero physical spacing/alignment classes (`ml/mr/pl/pr`,
  `text-left/right`) in the new components; logical properties
  throughout, so RTL mirroring holds.
- Status feedback is announced: duplicate success
  `role="status"`, duplicate failure and checkout failure
  `role="alert"`, upload queue summary/file states labelled,
  dropzone status `aria-live="polite"`, appearance radio groups
  labelled. Checkout success now carries `role="status"` too
  (this chunk).
- No `outline-none` without a focus ring in the new
  components; interactive elements use the shared button/link
  primitives audited in 4O.
- Remaining known gaps unchanged: 29 hardcoded aria-labels
  awaiting Ashu keys (6M), better-auth-ui internals, and
  browser/screen-reader verification not run.

## Stage 9P re-audit (2026-12-25)

Auth-ui wiring (9H) added dictionary-key localization overrides only; landmarks/labels/direction wiring unchanged. Static aria-labels 25 awaiting keys; auth-ui remaining 116 documented. Browser/screen-reader check not run. No copy invented.

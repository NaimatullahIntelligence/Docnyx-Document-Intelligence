# PWA Audit (Stage 5H)

Date: 2026-12-25.

## Already in place

- Manifest (`src/app/manifest.ts`): name/short_name, standalone
  display, start_url/scope `/`, theme/background colors, categories,
  192/512/maskable icons, three shortcuts (CV Builder, OCR PDF,
  PDF to Word).
- Service worker (`public/sw.js`): versioned static cache, precaches
  the offline page + icons, `skipWaiting` + old-cache cleanup on
  activate, cache-first for static assets only, network-first
  navigation with offline fallback, and it never intercepts `/api/`,
  non-GET, cross-origin or range requests.
- Registration on window load with `updateViaCache: "none"`, plus
  the 5G `no-cache` header on `/sw.js`, so updates land promptly.
- Install prompt component listens for `beforeinstallprompt`.
- Offline page copy is dictionary-wired (`system.offline*`, 4S).

## Fixed now

- Apple touch icon (180×180, already in `public/icons/`) added to
  the manifest icon list.

## Gaps (documented, not changed)

- Manifest `screenshots` is empty; richer install UI needs real
  screenshots from the deployed app (owner visual verdict first).
- No background sync / push; product decisions, not defects.
- Installability on a real device/browser has not been tested;
  needs the deployed HTTPS origin.

## Verified

Typecheck, full smokes (i18n 807 keys, contract), and `next build`
re-run green for this chunk.

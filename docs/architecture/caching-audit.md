# Caching Audit (Stage 5G)

Date: 2026-12-25.

## Already in place

- API JSON responses default to `Cache-Control: no-store`
  (`jsonResponse`), and `/api/health` + `/api/status` are `no-store`.
- OG images are the deliberate exception: public, 1-day browser /
  1-year shared cache with stale-while-revalidate.
- Result cache (`src/lib/server/result-cache.ts`) is bounded and
  conservative: SHA-256 keys over operation + options + input bytes,
  successful results only, 10-minute TTL, 32 MB total / 4 MB per
  entry / 200 entries, LRU eviction, in-flight request sharing,
  `RESULT_CACHE=off` kill switch.
- `/_next/static` assets get Next's immutable hashed caching;
  the service worker registers with `updateViaCache: "none"`.
- `cacheComponents` is off, so no component-level cache surprises;
  marketing routes are dynamic because the header reads the session
  (see performance audit).

## Fixed now

- `/sw.js` now serves `Cache-Control: no-cache, no-store,
  must-revalidate` so PWA updates always land.
- `/icons/*` serves a 7-day immutable public cache.

## Notes

- Result cache is per-process: correct for one small VM, revisit if
  the app ever runs multiple instances.
- No CDN cache rules exist yet; they belong to the deployment stage.

## Verified

Typecheck, full smokes (i18n 807 keys, contract), and `next build`
re-run green for this chunk.

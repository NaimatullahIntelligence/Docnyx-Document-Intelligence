# ESLint Decision Brief (Stage 5O)

Date: 2026-12-25. Product: **DOCNYX — Documents Intelligence
(Documents OS)**. No version change is executed by this brief.

## Problem (from 5K, verified by running it)

- Installed: `eslint` 10.9.1, `eslint-config-next` 16.3.3.
- Route 1, current `eslint.config.mjs` via `FlatCompat`: crashes
  loading the config (circular structure).
- Route 2, flat `eslint-config-next` import: crashes inside
  `eslint-plugin-react` (`getFilename is not a function`), an
  ESLint 10 API removal the plugin has not caught up with.
- There is no `lint` package script; `next.config.ts` sets
  `eslint.ignoreDuringBuilds`, so builds never lint. Typecheck
  (`strict: true`) is clean and enforced separately every chunk,
  so the gap is style/rules coverage, not type safety.

## Options

1. **Pin ESLint 9.x** (latest 9) and keep `eslint-config-next`
   16.3.3. Smallest change; plugin ecosystem supports ESLint 9.
   Needs Bun lockfile regeneration and a full lint run to triage
   whatever it flags. Risk: low. Cost: one dependency downgrade,
   reversible.
2. **Wait for plugin support** on ESLint 10 and stay unlinted.
   Zero work now; the gap stays open indefinitely and rule debt
   can grow unseen. Risk: slow drift.
3. **Drop ESLint, adopt a single-binary linter** (e.g. Biome).
   Fast and one config, but loses Next-specific rules
   (`@next/next` checks) and adds a new toolchain to learn.
   Risk: medium, bigger change than the problem needs.

## Recommendation

Option 1: pin ESLint 9.x, add a `lint` script, run it, fix or
explicitly waive findings in a follow-up chunk, then remove
`eslint.ignoreDuringBuilds` only once CI owns the gate. This is
Naimat's/Alexandra's call to execute; nothing changes until then.

## Verified

Brief only. Typecheck, full smokes (i18n 949 keys, contract), and
`next build` re-run green for this chunk; no dependency touched.

## Resolution (2026-12-25)

Implemented: ESLint pinned to `^9.39.5` (latest 9.x) and
`eslint.config.mjs` moved from the FlatCompat bridge to the native
flat exports (`eslint-config-next/core-web-vitals` +
`eslint-config-next/typescript`). Both changes were required:
pin alone still crashes in FlatCompat (circular-structure JSON
error), and native flat alone crashes under ESLint 10
(`eslint-plugin-react` `getFilename is not a function`).
`bun.lock` updated by bun; `lint` script added
(`eslint src scripts`).

First full run (src + scripts): ESLint executes and reports
45 errors / 16 warnings across 41 files, pre-existing backlog
(mainly `react-hooks/set-state-in-effect` 25,
`@typescript-eslint/no-explicit-any` 16,
`@typescript-eslint/no-unused-vars` 16 warnings). The one error
in Wave 3 text-size code was fixed in the same patch
(`useSyncExternalStore` instead of setState-in-effect). The
remaining backlog is reported, not hidden, and not mass-fixed
here; builds still do not lint (`ignoreDuringBuilds` unchanged).

Backlog chunk 1 (2026-12-25): all 16 `no-unused-vars` warnings
and all 16 `no-explicit-any` errors fixed without behavior
change — dead imports/consts removed, dead billing `changePlan`
removed, rest-sibling/underscore convention configured, smoke
scripts given typed API/OCR response shapes. Lint now: 29
errors / 0 warnings (`react-hooks/set-state-in-effect` 25 left
for its own careful chunk, plus 4 singletons).

Backlog chunk 2 (2026-12-25): 4 singleton errors fixed —
library quick-action `<a>` cards are now `next/link` `Link`,
privacy apostrophe escaped, open-email QR computed without
manual memoization, sidebar skeleton width fixed via lazy
state initializer. Lint now: 25 errors / 0 warnings, all
`react-hooks/set-state-in-effect` (own careful chunk).

Backlog chunk 3 (2026-12-25): `set-state-in-effect` 25
classified — hydration/mounted flag 3, browser external value
6 (matchMedia, userAgent, localStorage direction, URL result,
sessionStorage email x2), async fetch on mount 5 (library,
document detail, automations x3), derived/prop sync 8 (CV draft
x4, pending files, chat bridge, CV preview, CV snapshot),
library patterns 3 (carousel, photo editor x2). Safest group fixed: mounted flags
now use the existing `useIsHydrated` hook (moved to
`src/hooks/`), `useIsMobile` and palette `isMac` now
`useSyncExternalStore` with the same server snapshots as the
old initial state. Lint now: 20 errors / 0 warnings, all
`set-state-in-effect`; remaining groups flagged, not forced.

Backlog chunk 4 (2026-12-26): async-fetch group (library,
document detail, automations x3) fixed. Initial loading state
is now `true`; mount effects run an inline async fetch with a
cancellation guard and apply state after the await; refresh /
post-mutation reloads keep the `load()` wrapper with spinner
and error clearing (api-keys/webhooks reloads now also clear
the previous error, as workflows already did). Library remote
rows and the loading skeleton are derived from the signed-in
user, matching the old session-gated behavior; document detail
remounts per id (`key={id}`) so its loading state resets as
before. Lint now: 15 errors / 0 warnings, all
`set-state-in-effect`.

Backlog chunk 5 (2026-12-26): browser-value group (direction,
auth-result, sessionStorage email x2) fixed. The two auth
emails are read-only display values, now derived after
hydration instead of state+effect, so nothing editable can be
overwritten. Auth result is derived from the URL after
hydration with the same server fallback. Direction is an
external store over localStorage (server snapshot `ltr`, same
as before) with an in-memory fallback so the toggle still
works when storage is unavailable. Lint now: 11 errors / 0
warnings, all `set-state-in-effect`.

Backlog chunk 6 (2026-12-26): library patterns (carousel,
photo editor x2) fixed. Carousel scroll state is an external
store over the Embla api (`select`/`reInit` events, server
snapshot `false` as before); the old cleanup removed only the
`select` listener, both are now removed. Photo editor keeps
the loaded image tagged with its source and derives the
current image, and clamps offsets derivatively for draw/commit
(drag handler clamps too, so reverse-drag response is
unchanged). Lint now: 8 errors / 0 warnings, all
`set-state-in-effect` derived/prop sync.

Backlog chunk 7 (2026-12-26): derived/prop sync group (8)
behavior contracts, safest half fixed.

Contracts:
- CV draft clients x4 (cover-letter, intelligence, job-match,
  outreach): local CV seeded once from the draft store when it
  arrives; import/apply edits set local CV and draft together
  (autosave timing is those `setDraft` calls). FIXED: local
  override state with `cv = localCv ?? draft` derived; edits
  still set both, autosave calls untouched. Only difference:
  before any local edit, a later draft-store update now shows
  through instead of the first seed sticking.
- Tool workspace pendingFiles: consumes the library store's
  pending files once into an empty file list, then clears the
  store. FLAGGED: one-shot consumption timing; derived value
  would need the clear to move, risking double-consume.
- Chat workspace bridge: one-shot sessionStorage payload
  consumed on mount and appended to files. FLAGGED: consuming
  during render would break StrictMode/double-render safety.
- CV builder preview: HTML preview re-rendered in an effect
  on cv/template change. FLAGGED for its own chunk: useMemo
  moves render cost into render; check SSR/first paint first.
- CV builder saved snapshot: initial document snapshotted
  once for unsaved-changes reporting. FLAGGED with preview:
  lazy initializer changes what "initial" means if cv prop
  identity changes.

Lint now: 4 errors / 0 warnings, all `set-state-in-effect`
(the flagged four above).

Backlog chunk 8, final (2026-12-26): CV builder preview is
now `useMemo(() => renderCvHtml(cv, template))` (first paint
has the preview instead of an empty frame; same output), and
the saved snapshot is a lazy initializer over the initial
document, so "initial" keeps its meaning and dirty reporting
is unchanged. Two narrow `eslint-disable-next-line` remain,
each with its reason in code: tool workspace pendingFiles and
chat workspace bridge are one-shot handoffs consumed in an
effect exactly once; deriving/consuming during render would
risk double-consumption and is not StrictMode-safe. No blanket
disables. Lint now: 0 errors / 0 warnings.

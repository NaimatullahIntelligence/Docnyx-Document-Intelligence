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

# Code Quality Audit (Stage 5K)

Date: 2026-12-25.

## Findings

- TypeScript `strict: true`; `tsc --noEmit` is clean and runs in
  every chunk's verification. Only one `any` in `src/`; zero
  TODO/FIXME markers.
- `next.config.ts` still sets `typescript.ignoreBuildErrors` and
  `eslint.ignoreDuringBuilds` (Ideavo-era settings). Typecheck is
  enforced separately, but removing the flags is a deliberate step
  for when CI owns the gate — not flipped silently here.
- **ESLint is currently broken**: ESLint 10.9.1 crashes loading the
  config (`FlatCompat` circular structure), and the flat
  `eslint-config-next` route crashes in `eslint-plugin-react`
  (`getFilename is not a function`). Both routes were tried in this
  audit and reverted. Fixing lint needs a version decision
  (pin ESLint 9 or wait for plugin support) plus lockfile
  regeneration with Bun.
- No `lint` package script exists; `typecheck` does.
- Dead-code scan: no obvious orphan modules in the audited areas;
  the known unused-surface items are dictionary keys awaiting UI
  surfaces, documented in 4R/4S/5I, not dead code.

## Verified

Typecheck, full smokes (i18n 949 keys, contract), and `next build`
re-run green for this chunk.

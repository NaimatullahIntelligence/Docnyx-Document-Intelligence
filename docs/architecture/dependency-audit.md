# Dependency Audit (Stage 4Z)

Date: 2026-12-25. 75 dependencies, 14 devDependencies, `bun.lock`
present. `npm audit` could not run here (no npm lockfile/offline), so
no vulnerability counts are claimed.

## Fixed now (safe)

- The Ideavo preview script (`ideavo.min.js` from jsdelivr `@latest`)
  loaded on every production page. It is now development-only.
  Production pages no longer execute an unpinned third-party script.

## Risks to decide (not changed)

1. **`xlsx` 0.18.5** — the npm SheetJS line is old; fixes ship via the
   vendor CDN (0.20+). It parses user files, so this is the top
   dependency risk. Replacing/upgrading needs testing against the
   table/export smokes and a decision on the CDN tarball.
2. **`@ideavo/webpack-tagger`** sits in production dependencies; move
   to devDependencies when the lockfile can be regenerated with Bun.
3. **`@types/pdfjs-dist` 2.10** vs `pdfjs-dist` 6.5 — type package is
   far behind the runtime; check whether it is still needed.
4. **Duplicates:** `radix-ui` meta-package alongside 27 individual
   `@radix-ui/*` packages; `tailwindcss-animate` alongside
   `tw-animate-css`; `cn` package alongside the local `cn` helper
   pattern. Consolidation is cleanup, not urgent.
5. **No `engines`/`packageManager` pin** — Node/Bun versions are
   implicit. Pinning helps reproducible builds.
6. Core stack is current: Next 16.3.3, React 19.2.8, better-auth
   1.7.31, drizzle-orm 0.45.4, zod 4.1.12.

## Verified

Typecheck, full smokes (i18n 807 keys, contract), and `next build`
re-run green for this chunk.

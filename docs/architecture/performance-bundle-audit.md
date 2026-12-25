# Performance + Bundle Audit (Stage 4P)

Date: 2026-12-25. Based on the local `next build` output (no live
server, no Lighthouse run — those remain not-run).

## Findings

- `.next/static` totals ~3.7 MB; largest client chunks ~365 KB,
  ~337 KB, ~228 KB (uncompressed). No single runaway chunk.
- `.next/standalone` is ~169 MB, dominated by traced native/worker
  assets (canvas, tesseract, pdfjs standard fonts) included for the
  OCR/PDF paths via `outputFileTracingIncludes`. Expected for this
  product; trimming needs runtime testing on the deployment target.
- Almost every route builds as dynamic (`ƒ`), including marketing
  pages (home, pricing, guides). Cause: the site header reads the
  session (`headers()`) on every page. Making marketing routes static
  would need the session read moved behind a client island or
  `cacheComponents` (currently `false`) — a behavior-touching change,
  documented here rather than done silently.
- Fonts load via `next/font/google` (Inter, IBM Plex Sans Arabic,
  Geist Mono) with preconnect — good practice already.
- One raw `<img>` (CV photo editor, user-uploaded preview) — correct
  choice for blob previews; `next/image` would not help there.
- 106 client components; heavy libraries (pdfjs, tesseract, mammoth,
  xlsx, docx, pptxgenjs) are already `serverExternalPackages`.

## Safe optimization applied

- `experimental.optimizePackageImports: ["lucide-react"]` in
  `next.config.ts` — tree-shakes icon imports, no behavior change.

## Not done (needs decision/testing)

- Static marketing routes (header session refactor).
- Standalone image trimming (needs Docker/runtime verification).
- Lighthouse/Web-Vitals measurement against a running server.

## Verified

Typecheck, full smokes (i18n 483 keys), and `next build` re-run green
for this chunk.

## Stage 9T re-audit (2026-12-25)

Auth-ui wiring (9H) is dictionary-key localization overrides in the existing providers bundle; no new dependency. `next build` succeeds; this Next version's build output does not print per-route First Load sizes, so no bundle-size number is claimed here. Lighthouse not run. No new claim.

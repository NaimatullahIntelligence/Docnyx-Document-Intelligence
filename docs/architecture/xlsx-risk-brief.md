# xlsx Risk Brief (Stage 5P)

Date: 2026-12-25. Product: **DOCNYX — Documents Intelligence
(Documents OS)**. No dependency change is executed by this brief.

## Exposure (from 4Z, re-checked in code)

- Installed: `xlsx` ^0.18.5 (SheetJS npm line). Later fixes ship
  only via the vendor CDN (0.20+), not npm, so the npm version
  stays unpatched for known parser issues.
- Used in: `src/lib/pdf/xlsx.ts` (PDF→workbook),
  `src/lib/ocr/exports.ts`, `src/lib/sheets/analyze.ts` and
  `workbook.ts` (parsing user spreadsheets), `src/lib/generate/
  studio.ts` (dynamic import). Parsing untrusted files is the
  risk surface; writing workbooks is lower risk.
- Existing mitigations: 25 MB/file and 60 MB total caps, 20-file
  count cap, magic-byte MIME checks, page/image budgets, rate
  limiting, in-memory processing only (5D). These bound resource
  abuse but do not patch parser vulnerabilities.

## Options

1. **Vendor CDN build 0.20+** as a tarball dependency. Same API,
   patched parser. Needs lockfile regeneration and a check that
   the build environment can fetch the tarball. Risk: low-medium
   (supply-chain pinning must be exact, with integrity hash).
2. **Replace with `exceljs`** (npm, maintained). API differs;
   sheet analyze/workbook/exports need a rewrite and re-verification
   of typed cells/formats (Stage 1A behavior). Risk: medium,
   more work, clean npm supply chain.
3. **Keep 0.18.5 and harden around it**: stricter size/row caps
   for spreadsheet intake, parse in the bounded queue only.
   Zero dependency change; parser risk remains. Risk: residual.

## Recommendation

Option 1 if the tarball pin is acceptable, else Option 2 as the
durable fix before public launch; Option 3 only as an interim.
Decision is Naimat's/Alexandra's; nothing changes until then.

## Verified

Brief only. Typecheck, full smokes (i18n 949 keys, contract), and
`next build` re-run green for this chunk; no dependency touched.

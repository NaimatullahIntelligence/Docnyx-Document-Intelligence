# SEO / Metadata Audit (Stage 4Q)

Date: 2026-12-25. Static audit; no live crawl (site not deployed).

## Findings — mostly strong already

- Central `buildMetadata` in `src/lib/seo.ts`: canonical URL,
  hreflang (`en`, `x-default`, `ar` when an Arabic path exists),
  OpenGraph (1200×630 generated image, locale + alternate), Twitter
  summary_large_image card, keywords.
- Arabic flagship metadata exists for OCR and PDF-to-Word tools, plus
  Arabic country CV template metadata (SA/QA/AE and more).
- `sitemap.ts` and `robots.ts` present; robots disallows `/api/`,
  `/auth/`, `/library`, `/settings`, `/automations` and points to the
  sitemap. Guides smoke verifies 90 sitemap pages.
- JSON-LD structured data on home, tools, CV, guides, and OS pages
  via `src/components/json-ld.tsx`.
- SEO dictionary keys (12 `seo.*` in Ashu's index; home/converter/CV/
  guides/workspace/pricing/social already in the dictionary from 4D)
  keep `{price}` as a placeholder — no unconfirmed pricing published.

## Gap closed in this chunk

- Billing and library pages had metadata without a robots directive.
  Added `robots: { index: false, follow: false }` to both, matching
  the robots.txt disallow intent at page level.

## Not done / not verified

- Live crawl, Search Console, and social-card rendering checks need a
  deployed URL (Stage 4 activation, Naimat's decision).
- Arabic URL space beyond flagship tools remains a known gap from
  Stage 2 (full i18n URLs not built).

## Verified

Typecheck, full smokes (i18n 548 keys), and `next build` re-run green
for this chunk.

## Stage 9X re-audit (2026-12-25)

Auth-ui wiring (9H) touched localization overrides only; canonical/hreflang generation in `src/lib/seo.ts` unchanged (alternates canonical + languages incl. Arabic hreflang where an Arabic path exists). Noindex still on library, library detail, offline, settings billing/checkout/invoices, appearance, account, and not-found tool/guide states. Live crawl not run. No new claim.

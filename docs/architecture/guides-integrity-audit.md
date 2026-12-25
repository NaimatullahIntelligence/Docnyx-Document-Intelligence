# Guides content integrity audit (Stage 7J)

Evidence from `scripts/guides-smoke.ts`:

- 16 CV guides, slugs and country codes unique, required
  codes SA/QA/AE/KW/OM/BH/PK/IN/BD/NP/LK/GB/DE/FR/PH/EG.
- Every guide: 3+ sections with headings/paragraphs, 2+
  FAQs, title/description/intro/market present, tool links
  resolve to real catalog tools (no broken internal tool
  references), related guides same-region first, no self.
- Sitemap match: 16 guide SEO entries = 16 guides, each in
  PUBLIC_PAGES exactly once; 90 sitemap pages total, paths
  unique/absolute, every page has title + description.
- Arabic/English relationship: 6 Gulf guides carry Arabic
  blocks with real Arabic text and shaped sections; other
  guides are English with Arabic headings only where the
  country template provides them (7I). No Arabic invented.
- Structured data: article/breadcrumb/FAQ/itemList/
  webApplication schemas serialisable with @context.

Gaps closed in 7J (smoke): guide titles unique, guide
descriptions unique, claim scan (no "guaranteed",
"unlimited", "free forever", "100% accurate" in guide
copy), Arabic block section shape + Arabic-text check.

Live crawl/Search Console need a deployed URL (Stage 4).

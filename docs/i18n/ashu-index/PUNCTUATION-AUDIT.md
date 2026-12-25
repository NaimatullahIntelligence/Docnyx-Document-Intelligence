# Punctuation and capitalization audit (draft) — DOCNYX — Documents Intelligence (Documents OS)

Audit of the v4 merge set (879 keys), EN and AR. Draft report only; no change applied. Nothing published. Film paused. Exact name lock without full stop; approved copy locks preserved; no new claim.

## Consistent

- Ellipsis: the single character … is used everywhere (36 EN strings, 36 AR strings, same keys). No three-dot "..." anywhere.
- Arabic punctuation: question mark is ؟ in all 21 question strings, matching the 21 EN "?" keys exactly; comma is ، (59 strings); no ASCII "?" or "," left in any Arabic string.
- Buttons and links: none ends with a full stop, in either language.
- Headings: sentence case throughout, none ends with a full stop. The only capitalised words mid-heading are proper names (Arabic, English, DOCNYX, PDF, DOCX, CV).
- Apostrophes: straight ' in all 71 contraction strings, no curly ’ mixed in.
- Exclamation mark: exactly one string in each language (`checklist.all_done_line`), same key both sides.
- No double spaces, no leading/trailing spaces, no labels ending with a colon in either language.
- Sentence-ending full stops match between EN and AR on every key.

## Intentional, keep

- SEO/social titles use title case ("Convert PDF to DOCX Online | DOCNYX", "Your Workspace | DOCNYX"). That is standard for browser tabs and search results and differs from in-page sentence-case headings on purpose.
- The locked product name keeps its capitals and em dash exactly: DOCNYX — Documents Intelligence (Documents OS), no full stop.

## Mismatch to decide (draft proposal)

| Key | Current value | Proposal | Reason |
| --- | --- | --- | --- |
| `converter.heading` | PDF to DOCX Converter | PDF to DOCX converter | Sentence case like every other heading; matches `landing.feature_converter_heading` |
| `about.tool_converter_heading` | PDF to DOCX Converter | PDF to DOCX converter | Same as above |

Arabic values (محوّل PDF إلى DOCX) are unaffected; only EN capital C changes.

## Summary

- 879 keys checked in EN and AR.
- Punctuation is consistent across the set; 2 keys share one capitalisation mismatch, listed above with a proposal.
- No change applied; this report is draft.

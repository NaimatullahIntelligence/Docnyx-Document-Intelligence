# Ashu v8 merge reconcile — plan and chunk 1

DOCNYX — Documents Intelligence (Documents OS). Source: Ashu
`FINAL-SUMMARY.md` + `en.merge-v8.json` / `ar.merge-v8.json` + `BIDI-AUDIT.md`
(shared 2026-12-25). Merge set v8 is current; v2–v7 superseded, not merged
from. Master index 2504 = merge v8 879 + pricing hold 18 + placeholder 267
+ draft 1340. Held sets stay held: no pricing claim, no placeholder/draft
key merged in this chunk, nothing published.

## Method

- Verified the actual files: EN 879 keys, AR 879 keys, identical key sets,
  zero `{placeholder}` tokens in the merge set.
- Compared by English content against the repo dictionary (1121 keys),
  the same content method used for earlier index reconciles. Dictionary
  key names keep the camelCase pattern (`document_detail` →
  `documentDetail` style); Ashu snake_case is inventory only.
- No silent overwrite: where the repo already has the key or the wording
  with different text, the repo text stays and the difference is flagged
  below for Lead decision.

## Chunk 1 result (this change)

- Before: 837 of 879 v8 English values already in the dictionary.
- Added 34 genuinely new keys (EN + AR, exact Ashu wording), including
  `productDefinition.definition` and `productDefinition.accessAfterApproval`,
  `seo.homeTitle`, `social.title`, `nav.footerLine`, the `recent.*`,
  `languageRegion.*`, `accessibility.*` and `ariaLabels.*` sets.
  Dictionary 1121 → 1155 keys, EN/AR parity kept.
- After: 875 of 879 v8 English values present by content. The remaining 4
  are wording conflicts on existing keys (below), not missing keys.
- `account.languageArabic`-style values (`العربية` in both languages) are
  legitimate same-in-both entries and are allowlisted in the i18n smoke.

## Flagged conflicts — Lead decision, nothing overwritten

Existing-key wording conflicts (repo text kept):

1. `validation.invalidCharacters` — repo "This field contains invalid
   characters." vs v8 "This field contains characters that aren't allowed."
2. `feedback.ariaYes` / `feedback.ariaNo` — v8 aria wording differs from
   the repo's existing aria text.
3. `checklist.intro` — v8 adds "in your workspace" (EN and AR).
4. `landing.footerLine` — repo "DOCNYX — documents in Arabic and English."
   vs v8 full name lock line. The v8 line matches the name lock; recommend
   adopting it, but it is a wording change so it waits for Lead.
5. `account.languageArabic` — repo EN "Arabic" vs v8 EN "العربية"
   (AR identical). Same question for the new `appearance.languageArabic`
   and `languageRegion.languageArabic`, added as supplied.
6. `pagination.ariaPreviousPage` / `ariaNextPage` — EN matches, AR differs
   (v8 "السابق، الصفحة السابقة" style vs repo "الصفحة السابقة").

Arabic wording mismatches where English already matches: 35 v8 keys map to
a dictionary key whose Arabic differs. Most are the v6 tone change (يرجى
removed, e.g. `billing.paymentFailure`, `state.sessionEnded`,
`toast.uploadFailed`) plus terminology unifications (`term.limit`
حد المستندات, `billing.yourUsage` استخدامك, `term.upload` ارفع,
`term.download` نزّل). These are exactly the audited v3/v6 changes, so the
recommendation is to adopt v8 Arabic in chunk 2 as one reviewed change —
but each is a wording overwrite, so chunk 1 flags rather than applies.

## Bidi isolation and wrap notes (from BIDI-AUDIT.md)

- The 267 placeholder strings stay held; when released, wrap every
  inserted runtime value in bidi isolation (`<bdi>` in HTML, FSI U+2068 …
  PDI U+2069 in plain text) instead of editing strings. Priority:
  user-generated names/filenames, emails, money/numbers, dates, invoice
  numbers. 60 Arabic placeholder strings begin with a value and 172 end
  with one — highest-value isolation checks.
- `{percent}` sign placement and `{price}` currency symbol come from the
  formatter, not the string.
- Length audit: truncation risk low; wording stays, buttons and headings
  are allowed to wrap. Do not shorten Ashu copy to fit.

## Next chunks

1. Chunk 2 (after Lead approval): adopt the 35 flagged Arabic tone/
   terminology updates and resolve the 6 existing-key conflicts above.
2. Then wire the 31 hardcoded aria-labels to dictionary keys where v8
   supplies them, keeping aria aliases separate where screen-reader
   context differs.
3. Pricing hold (18), placeholder (267) and draft (1340) keys release only
   as their decisions land.

## Verification

Typecheck clean, full smokes pass (i18n 1155 keys), `next build`
succeeded. لوحة المعلومات and يرجى checks apply to the merge set as
supplied; repo Arabic still contains يرجى in the flagged keys until
chunk 2 is approved — recorded honestly, not hidden.

## Chunk 2 (Lead approved 2026-12-25)

Adopted v8 Arabic for the 35 flagged tone/terminology mismatches: 26
dictionary keys updated (several v8 keys share one dictionary key; no
same-key Arabic conflict). English wording conflicts stay on repo text,
flagged above for separate review. يرجى now remains only in two
placeholder-held strings (`email.verify.body`, `system.serverErrorBody`)
that are not part of the v8 merge set; they change when placeholder keys
are released, not by inventing copy here.

## Chunk 3 (aria-label wiring)

Static hardcoded `aria-label="..."` in src: 31 → 25. Wired the exact
dictionary matches: breadcrumb landmarks (page header, CV page, ui
breadcrumb) on `ariaLabels.breadcrumbNav`, and ui pagination on
`pagination.ariaPagination` / `ariaPreviousPage` / `ariaNextPage`
(contract smoke locks this). The remaining 25 have no exact key in the
v8 merge set (e.g. "Letter type", "Open command palette", "Toggle
Sidebar", photo-editor Zoom/Brightness) or a different screen-reader
context ("Contrast" in the photo editor is not the accessibility
contrast setting; "Primary"/"Mobile" nav landmarks are not the
"Main navigation" wording) — documented, not force-fit, no Arabic
invented. They wire when Ashu copy for them is released.

## Chunk 4 (Lead approved 2026-12-25): 6 English conflicts adopted

Per Lead approval, the 6 flagged conflict groups now use
v8 wording (EN + AR), each noted, none silent:
validation.invalidCharacters, feedback.ariaYes/ariaNo,
checklist.intro (adds "in your workspace"),
landing.footerLine (full name-lock line),
account.languageArabic (العربية in both),
pagination.ariaPreviousPage/ariaNextPage.
v8 coverage is now 879/879 by content.

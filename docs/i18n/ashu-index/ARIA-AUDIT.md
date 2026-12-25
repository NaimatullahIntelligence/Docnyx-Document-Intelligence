# Aria-label consistency audit (draft) — DOCNYX — Documents Intelligence (Documents OS)

Audit of aria labels in the v3 merge set (879 keys), plus the Stage 5R `aria_labels.*` set. Draft report only; no change applied. Nothing published. Film paused. Exact name lock without full stop; approved copy locks preserved; no new claim.

Method: each aria label was compared with its visible label in EN and AR. The check that matters for voice control (WCAG Label in Name) is that the accessible name starts with the visible text, so a user can say what they see.

## Scope note

- v3 contains 45 keys with `aria` in the name.
- Of the 30 Stage 5R `aria_labels.*` keys, 12 are in v3 (nav, breadcrumb, pagination). 15 are draft (command palette 6, photo editor 9) and 3 are placeholder (`breadcrumb_current`, `pagination_page`, `pagination_go_to_page`, runtime values). The draft/placeholder ones are noted at the end; they are not in the merge set.

## Consistent

- Icon-only controls have clear names with no visible text to conflict with: Open/Close menu (فتح/إغلاق القائمة), Account menu, Language menu, Show/Hide password, Clear search (مسح البحث, identical to the visible clear button), Breadcrumb home "Home" / الرئيسية (matches `nav.home`).
- Landmark labels are consistent: Main navigation / التنقل الرئيسي, Pagination / التنقل بين الصفحات, Breadcrumb / مسار التنقل. Invoice history / سجل الفواتير labels the table under the visible "Invoices" / الفواتير heading; as a table caption name that is acceptable, flagged here only for awareness.
- Live-region announcements (converter states, unsaved-changes announcement, loading) are sentences, not control names; no visible-label conflict.
- `search.aria_label` "Search" / البحث matches the visible search label exactly. Note: if this label is ever applied to the search button instead of the field, AR would mismatch the button's بحث; keep it on the field.

## Label-in-name mismatches to decide (draft proposals)

| Key | Visible text | Aria text | Proposal |
| --- | --- | --- | --- |
| `pagination.aria_previous_page` | Previous / السابق | Go to previous page / الذهاب إلى الصفحة السابقة | "Previous page" / الصفحة السابقة, matching `aria_labels.pagination_previous`; starts with the visible word in EN. AR still does not start with السابق — if strict AR label-in-name is wanted, use السابق، الصفحة السابقة |
| `pagination.aria_next_page` | Next / التالي | Go to next page / الذهاب إلى الصفحة التالية | "Next page" / الصفحة التالية, matching `aria_labels.pagination_next`; same AR note with التالي |
| `feedback.aria_yes` | Yes, it helped / نعم، كان مفيدًا | Yes, this guide was helpful / نعم، كان هذا الدليل مفيدًا | Start with the visible text: "Yes, it helped. This guide was helpful" / نعم، كان مفيدًا. كان هذا الدليل مفيدًا — or drop the aria label and let the visible text be the name |
| `feedback.aria_no` | No, not really / لا، ليس كثيرًا | No, this guide was not helpful / لا، لم يكن هذا الدليل مفيدًا | Same approach: "No, not really. This guide was not helpful" / لا، ليس كثيرًا. لم يكن هذا الدليل مفيدًا |
| `export.aria_choose_format` | Choose a format / اختر صيغة | Choose a download format / اختر صيغة التنزيل | "Choose a format" / اختر صيغة to match the heading, or change the visible heading to include download |
| `recent.aria_clear` | Clear activity / مسح النشاط | Clear recent activity / مسح النشاط الأخير | "Clear activity" / مسح النشاط to match the button; context is already the recent section |
| `guide_article.toc_aria` | On this page / في هذه الصفحة | Table of contents / جدول المحتويات | Navigation landmark, so voice-control risk is low; for strict matching use "On this page" / في هذه الصفحة, or keep the clearer landmark name — Lead's choice |
| `cv_preview.aria_preview` | Preview your CV / معاينة سيرتك الذاتية | Preview of your CV / معاينة سيرتك الذاتية | EN only: "Preview your CV" to match the heading; AR already identical |

## Duplicate aria keys (already in canonical mapping)

The same accessible names exist under several keys: `aria.open_menu`, `nav.aria_open_menu`, `aria_labels.nav_open_menu` (and close menu, main navigation likewise); `pagination.aria_pagination` and `aria_labels.pagination_nav`. Strings are identical, so there is no user-facing inconsistency; which key survives is the canonical-mapping decision already with Chaandni/Lead. Keep aria aliases separate where screen-reader context differs, as noted there.

## Draft/placeholder Stage 5R labels (not in v3)

- Command palette (6 draft) and photo editor (9 draft): labels are consistent in form (verb + object, EN/AR mirror). They wait on confirming those surfaces exist; visible-label matching can only be checked against the real UI.
- `aria_labels.pagination_go_to_page` "Go to page {page}" / الانتقال إلى الصفحة {page} uses الانتقال where `pagination.aria_go_to_page` uses الذهاب. Proposal: unify to الذهاب إلى الصفحة {page} when these keys are released.
- `aria_labels.breadcrumb_current` "Current page: {page_title}" is a status label, not a control name; no visible-label conflict expected.

## Summary

- 45 aria keys in v3 checked in EN and AR.
- 8 label-in-name mismatches listed with proposals; the rest are consistent or landmark/announcement labels with no visible text to match.
- No change applied; this report is draft.

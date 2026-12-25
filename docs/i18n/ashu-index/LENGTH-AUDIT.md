# Length and mobile truncation risk audit (draft) — DOCNYX — Documents Intelligence (Documents OS)

Audit of button, heading, label, link and title strings in the v7 merge set (879 keys; 324 UI strings checked, including 94 buttons). Draft report only; no change applied. Nothing published. Film paused. Exact name lock without full stop; approved copy locks preserved; no new claim.

## Overall risk: low

- Arabic is not systematically longer than English here: across the 324 UI strings, total Arabic length is about the same as English (ratio 1.00). Arabic script is also narrower per character, so equal character counts usually take less screen width.
- Buttons are short: the longest button in either language is 27 characters (`appearance.reset_button`, Arabic). No button exceeds 28 characters, so normal mobile buttons should not truncate if they can grow or wrap.
- Only 3 UI strings exceed 40 characters in either language, and all 3 are browser-tab/search titles, not on-screen buttons or headings.

## Watch list (longest strings)

| Key | EN chars | AR chars | Note |
| --- | --- | --- | --- |
| `seo.cv_builder_title` | 41 | 49 | Browser tab title; tabs truncate by design, meaning stays clear from the start. No change proposed. |
| `seo.home_title` / `social.title` | 46 | 46 | The locked product name itself; must not be shortened. Tab truncation acceptable. |
| `seo.converter_title` | 35 | 40 | Browser tab title; acceptable. |
| `unsaved.cv_heading` | 18 | 36 | Arabic dialog heading is twice the English length (تغييرات غير محفوظة في السيرة الذاتية). Dialog headings can wrap; risk only if the dialog forces one line. Optional shorter form: تغييرات سيرة ذاتية غير محفوظة (28 chars), slightly less natural. Recommendation: allow wrap, keep current wording. |
| `system.not_found_heading` | 26 | 33 | Page heading, wraps safely. No change proposed. |
| `feedback.comment_label` | 35 | 31 | Form label, wraps safely. No change proposed. |
| `appearance.reset_button` | 17 | 27 | Longest button (إعادة التعيين إلى الافتراضي). Fits a full-width mobile button; risk only in a narrow side-by-side row. Optional shorter form: العودة إلى الافتراضي (20 chars, "back to default"). |
| `auth.verify_resend_button` | 25 | 23 | Longest English button; fits full-width. No change proposed. |
| `auth.forgot_button` / `auth.reset_button` | 15 / 14 | 24 / 23 | Arabic longer but within safe button length. No change proposed. |

## Recommendations for Chaandni (integration notes, not copy changes)

1. Let buttons grow with text and allow two-line wrap on narrow screens; do not fix button widths to the English length.
2. Dialog and page headings should wrap, never truncate with ellipsis, in both languages.
3. Browser-tab titles (`seo.*`, `social.title`) will truncate in tabs; that is expected and safe because the product name or page topic comes first.

## Summary

- 324 UI strings checked: truncation risk is low; Arabic length matches English overall.
- 2 optional shorter Arabic forms listed (`unsaved.cv_heading`, `appearance.reset_button`); both current forms are safe if wrapping is allowed.
- No change applied; this report is draft.

# DOCNYX — Documents Intelligence (Documents OS)
## Placeholder tone consistency audit — 267 placeholder keys

Report only. No string was changed in this audit, no new claim is made, and the test-mode line stays exactly as written. Proposed forms below are for the release of each key, with a changelog entry, under Lead approval.

## Summary

- Keys checked: **267 placeholder keys**, English and Arabic.
- Inconsistencies found: **3 keys** needing a release-day form (table A), plus **3 role-based patterns** that look inconsistent but should stay as they are (table B).
- Everything else is consistent with the settled rules: no dialect, non-blaming error tone, direct imperative, settled terminology, Arabic punctuation (؟ in all 12 question strings, ، commas, no ASCII ? or , in Arabic), single-character ellipsis … in both languages (2 keys each), no jargon words.
- Dashboard term: no placeholder key uses either dashboard form, so nothing to unify there.
- Topic/Subject: no placeholder key uses الموضوع or التصنيف, so the v8 split needs no release-day follow-up here.
- Test-mode placeholder keys: `email.receipt_body` and `checkout.success_body` both carry the test-mode line in both languages, unchanged.

## A. Release-day unifications — 3 keys

| Key | Current Arabic | Proposed Arabic at release | Why |
|---|---|---|---|
| `email.verify_body` | يرجى تأكيد هذا البريد الإلكتروني لإكمال إعداد حسابك في DOCNYX. تنتهي صلاحية هذا الرابط خلال {expiry_time}: {verification_link} | أكّد هذا البريد الإلكتروني لإكمال إعداد حسابك في DOCNYX. تنتهي صلاحية هذا الرابط خلال {expiry_time}: {verification_link} | يرجى + verbal noun is the old formality shape; v6 unified the merge set to direct imperative. Lead already decided this unifies at release |
| `system.server_error_body` | نعتذر عن ذلك. يرجى المحاولة مرة أخرى بعد قليل. وإذا استمرت المشكلة، تواصل معنا على {support_email}. | نعتذر عن ذلك. حاول مرة أخرى بعد قليل. وإذا استمرت المشكلة، تواصل معنا على {support_email}. | Same يرجى shape, the only other placeholder key carrying it. Direct imperative matches the settled tone; English "Please try again" needs no change |
| `email.verify_button` | تحقق من البريد | تأكيد البريد الإلكتروني | Settled verify variant is تأكيد (v8, `account.verify_email_link`); the button should match the in-app action. Lead already decided this unifies at release |

## B. Looks inconsistent, keep as is — role-based patterns

1. **تحقق in headings and nouns.** `email.verify_subject` and `email.verify_heading` (تحقق من بريدك الإلكتروني) are headings, and the settled heading form keeps تحقق — only the action/button form is تأكيد. `auth.verify_sent_body` (رابط تحقق) and `auth.verify_expired_body` (روابط التحقق) use تحقق as the noun "verification", which is correct and consistent. No change proposed for these 4 keys.
2. **حد الاستخدام in one question.** `faq.limit_reached_question` asks ماذا يحدث عندما أصل إلى حد الاستخدام؟ while the answer and `term.limit` now say حد المستندات. This is the user asking about "my limit" in general, and the answer names the document limit precisely. If the Lead prefers one term everywhere, the release-day form would be ماذا يحدث عندما أصل إلى حد المستندات؟ — flagged here for that choice, not proposed as a correction. Note the v8 revisit condition: if non-document limits appear at pricing release, حد الاستخدام in the question is the safer general form.
3. **الحد الخاص بك in limit-reset lines.** `billing.limit_reached_body`, `faq.limit_reached_answer`, and `toast.limit_resets` say الحد الخاص بك ("your limit") for the reset moment, while the limit itself is حد المستندات. Role-based: the named limit vs your personal allowance. Consistent across all three keys; no change proposed.

## C. Checks that passed clean

- **Formality:** apart from the 2 يرجى keys in table A, every request uses the direct imperative, matching the merge set after v6.
- **Error tone:** non-blaming throughout (تعذّر style, نعتذر عن ذلك for server errors); no string blames the user.
- **Terminology:** مستند/ملف kept distinct; رفع for upload, تنزيل for download (9 keys), تحميل only in the loading sense (`pagination.aria_more_loaded`, `access.page_loaded`); السيرة الذاتية consistent.
- **Punctuation:** Arabic ؟ in all 12 question strings, matching the English ? keys; ، in 20 Arabic strings; no ASCII ? or , left in Arabic; ellipsis is the single character … in both languages; no "..." anywhere.
- **English tone:** plain words, contractions consistent, no jargon (no utilize/leverage/functionality/kindly/please note); "Please" appears only in polite-request sentences, the settled pattern.
- **Placeholders:** unchanged by this audit; EN/AR placeholder sets were already verified identical on all 267 keys.

## Release instruction

When each table-A key releases with its wave, apply the proposed Arabic form in the same release, record old/new in that release's changelog, and re-run QA sections A, B, and H. Table B needs no action unless the Lead chooses the single-term option for `faq.limit_reached_question`.

Counts unchanged: merge v8 879, pricing hold 18, placeholder 267, draft 1340. Nothing published; film paused.

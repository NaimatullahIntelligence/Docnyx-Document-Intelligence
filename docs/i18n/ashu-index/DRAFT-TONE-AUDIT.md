# DOCNYX — Documents Intelligence (Documents OS)
## Draft tone consistency audit — 1340 draft keys

Report only. No string was changed in this audit, no feature is confirmed by it, no new claim is made, and every test-mode line stays exactly as written. Proposed forms below are for the release of each key, only if its surface is marked ships, with a changelog entry, under Lead approval.

## Summary

- Keys checked: **1340 draft keys**, English and Arabic.
- Inconsistencies found: **one pattern across 56 keys** needing a release-day form (table A), plus **role-based patterns** that look inconsistent but should stay as they are (table B).
- Clean results: **no يرجى anywhere in the draft set** — the old formality shape survives only in the 2 placeholder keys already recorded. No dialect words. No blaming tone: تعذّر appears in 112 failure strings, the settled non-blaming shape. No ASCII ? or , in Arabic; ؟ in all 8 question strings, matching English; ellipsis is the single character … in both languages (109 keys each); no "..." anywhere; no jargon words.
- Dashboard term: no draft key uses either dashboard form.
- حد الاستخدام: no draft key uses it.
- Test-mode draft keys: 6 (`tax_details.test_mode_note`, `coupons.test_mode_note`, `credits.test_mode_note`, `receipt_detail.test_mode_note`, `refund_page.test_mode_note`, `refund_detail_page.test_mode`), all carrying the test-mode line in both languages, unchanged.

## A. Release-day unification — Topic label, 56 keys

The v8 Lead decision split Topic (التصنيف) from Subject (الموضوع) in the merge set. The draft skeletons were written before that split, so every draft Topic label still says الموضوع:

- Current: EN "Topic" / AR الموضوع on all **56** `*.topic_label` draft keys (the page and detail-page skeletons: security, privacy, terms, refund, cookie, acceptable use, copyright, accessibility statement, licenses, sitemap, locations, team, investors, awards, case studies, roadmap, customers, sustainability, diversity, glossary, comparison, migration, integrations directory, and the changelog/guide/blog/event/template/help-article/case-study/customer/partner/job/award/press/webinar/integration/affiliate/marketplace/community/developer/enterprise/survey/testimonial/newsletter/beta/waitlist/status/help-center/onboarding-tour/NPS/security/privacy/terms/refund/cookie detail pages).
- Proposed at release: AR التصنيف, matching `support.topic_label` in v8. English unchanged.
- The one draft Subject key, `support_tickets.subject_label` (EN "Subject" / AR الموضوع), is already correct and stays الموضوع.

This is one mechanical replacement repeated 56 times, applied only to surfaces marked ships, recorded once in that release's changelog. If a surface is marked never, its key retires with the skeleton and needs no change.

## B. Looks inconsistent, keep as is — role-based patterns

1. **تحقق as "check / verification", not the verify-email action.** Six draft keys use تحقق, all in the check sense: `import.failed`, `coupons.failed`, `credits.failed` (تحقق من الملف / تحقق منه — "check it"), `coupons.loading` (جارٍ التحقق من الرمز), `two_factor.verified_message` (تم التحقق). The one action button, `two_factor.verify_button` (EN "Verify" / AR تحقق), is a code-entry verify, a different action from confirming an email address, so تحقق is the right verb there; the settled تأكيد variant belongs to the email-confirmation action. Flagged for the Lead only in case one verb is wanted for every Verify button; no change proposed.
2. **تأكيد confirm buttons.** `plan_change.downgrade_confirm_button` and `plan_change.cancel_confirm_button` use تأكيد for "Confirm downgrade/cancellation" — the settled confirm form, consistent. No change.
3. **"Please" in English failure lines.** 111 draft strings use "Please" in the polite-request pattern ("Please check the file and try again"), matching the merge set's settled pattern, and the Arabic side uses the direct imperative with no يرجى. Consistent across both languages' own conventions; no change.

## C. Checks that passed clean

- **Formality:** direct imperative throughout; zero يرجى in 1340 draft keys.
- **Dialect:** none found. (A scan hit on إليه in `faq.ocr_question` is standard Arabic, not dialect.)
- **Error tone:** non-blaming throughout; تعذّر in 112 strings; no string blames the user.
- **Punctuation:** Arabic ؟ in all 8 question strings, matching English ?; no ASCII ? or , in Arabic; ellipsis … single character in both languages (109 keys each); buttons and headings carry no final full stop.
- **English tone:** plain words, no jargon (no utilize/leverage/functionality/kindly/please note/invalid).
- **Placeholders:** unchanged by this audit; draft strings carry placeholders only, no real names, addresses, codes, or values.

## Release instruction

When a draft surface is marked ships, apply the table-A Topic form to its `topic_label` key in the same release, record it in that release's changelog, and re-run QA sections A, B, and H. Table B needs no action unless the Lead chooses one verb for every Verify button.

Counts unchanged: merge v8 879, pricing hold 18, placeholder 267, draft 1340. Nothing published; film paused.

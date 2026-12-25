# Integration QA checklist — DOCNYX — Documents Intelligence (Documents OS)

For Chaandni, after merging v8. Every check has an expected result so pass/fail is unambiguous. No new copy or claim; this only checks the existing locks. Nothing published. Film paused.

Exact name lock: **DOCNYX — Documents Intelligence (Documents OS)**, without a full stop as part of the name. Approved copy locks: approved definition and Arabic name; full name first/hero, then DOCNYX; no pricing section or claim yet; no privacy claim without confirmation; link later; access after approval, no timeline promise.

## A. Key counts and language parity

- [ ] EN dictionary contains the 879 v8 keys. **Expected: exactly the `en.v8.json` key set from this bundle is present** (repo may have other pre-existing keys; none of the 879 missing).
- [ ] AR dictionary contains the 879 v8 keys. **Expected: exactly the `ar.v8.json` key set present.**
- [ ] EN/AR parity for bundle keys. **Expected: identical 879-key sets; zero keys in one language only.**
- [ ] No excluded key merged. **Expected: zero of the 267 placeholder and 1340 draft keys from `EXCLUSIONS.md` present from this bundle.**
- [ ] Reconciliation. **Expected: 879 merged + 18 pricing hold + 267 placeholder + 1340 draft = 2504 master index keys accounted for.**

## B. Placeholders

- [ ] Placeholder scan of merged strings. **Expected: zero merged EN or AR strings contain a `{placeholder}` token.**
- [ ] Held placeholder keys stay held. **Expected: no `{price}`, `{plan}`, `{retention_note}` etc. visible anywhere in the UI.**

## C. Pricing hold and billing

- [ ] Pricing keys absent. **Expected: zero `pricing.*` keys, no `nav.pricing`, no `landing.footer_pricing` from this bundle; no pricing page/section/claim.**
- [ ] No price, plan name or benefit anywhere from this bundle. **Expected: none.**
- [ ] Merged billing copy keeps test mode. **Expected: billing/checkout/invoice strings still say test mode and no real charge, exactly as in v8.**

## D. Name lock and approved definition

- [ ] Full name exact. **Expected: every full-name occurrence reads "DOCNYX — Documents Intelligence (Documents OS)" — em dash, capitals, no full stop as part of the name.**
- [ ] Arabic name exact. **Expected: "ذكاء المستندات (نظام تشغيل المستندات)" where the full Arabic name is used.**
- [ ] Definition exact. **Expected: `product_definition.definition` EN "DOCNYX — Documents Intelligence (Documents OS) understands documents in one workspace, classifies them, extracts fields and suggests the next action, in Arabic and English." and the v8 Arabic.**
- [ ] Access line exact. **Expected: `product_definition.access_after_approval` "Access is available after approval." / يتاح الوصول بعد الموافقة. — no timeline added.**
- [ ] No privacy/retention/sharing claim beyond the locks. **Expected: none.**

## E. Taglines and SEO/system titles

- [ ] `seo.home_title` and `social.title`. **Expected EN: "DOCNYX — Documents Intelligence (Documents OS)"; AR: "DOCNYX — ذكاء المستندات (نظام تشغيل المستندات)".**
- [ ] `landing.footer_line` and `nav.footer_line`. **Expected EN: "DOCNYX — Documents Intelligence (Documents OS), in Arabic and English."; AR: "DOCNYX — ذكاء المستندات (نظام تشغيل المستندات)، بالعربية والإنجليزية."**
- [ ] 8 SEO/system titles exact, `|` separator kept, no bilingual mirror. **Expected:**
  - `seo.converter_title`: "Convert PDF to DOCX Online | DOCNYX" / "تحويل PDF إلى DOCX عبر الإنترنت | DOCNYX"
  - `seo.cv_builder_title`: "CV Builder in Arabic and English | DOCNYX" / "منشئ السيرة الذاتية بالعربية والإنجليزية | DOCNYX"
  - `seo.guides_title`: "Guides | DOCNYX" / "الأدلة | DOCNYX"
  - `seo.workspace_title`: "Your Workspace | DOCNYX" / "مساحة عملك | DOCNYX"
  - `system.not_found_title`: "Page not found | DOCNYX" / "الصفحة غير موجودة | DOCNYX"
  - `system.server_error_title`: "Something went wrong | DOCNYX" / "حدث خطأ ما | DOCNYX"
  - `system.offline_title`: "You're offline | DOCNYX" / "أنت غير متصل | DOCNYX"
  - `system.access_denied_title`: "Sign in required | DOCNYX" / "تسجيل الدخول مطلوب | DOCNYX"

## F. Terminology spot checks

- [ ] Dashboard term. **Expected: لوحة التحكم everywhere; لوحة المعلومات zero occurrences.**
- [ ] Arabic tone. **Expected: يرجى zero occurrences in merged Arabic.**
- [ ] Lead-flag keys. **Expected: `support.topic_label` التصنيف; `account.verify_email_link` تأكيد بريدك الإلكتروني; `term.limit` حد المستندات.**
- [ ] Changed keys landed. **Expected: every key in `CHANGELOG-V2.md` … `CHANGELOG-V8.md` matches its "new" EN/AR value exactly.**

## G. Canonical mapping (only if applied at integration)

- [ ] Group A only. **Expected: at most the 130 Group A aliases from `CANONICAL-DECISION-PROPOSALS.md` resolved to canonical keys; Groups B–E (50 context keys) still separate.**
- [ ] Alias integrity. **Expected: every applied alias resolves to its canonical key; no self-maps; no alias points outside the merged set; wording unchanged in both languages.**

## H. Runtime rendering (when placeholder keys are released)

- [ ] Bidi isolation. **Expected: every inserted runtime value wrapped in `<bdi>` (HTML) or FSI U+2068 … PDI U+2069 (plain text), per `BIDI-AUDIT.md`; Latin filename/email followed by Arabic punctuation renders punctuation on the correct side.**
- [ ] Money/percent/dates from formatter. **Expected: currency symbol/position and percent-sign side come from the locale formatter per `FORMAT-GUIDE.md`, not hard-coded in strings.**
- [ ] Arabic plurals. **Expected: count strings use the 1 / 2 / 3–10 / 11+ forms; no single form forced for all counts.**

## I. Layout and wrapping

- [ ] Buttons grow/wrap. **Expected: no fixed button width from English length; longest Arabic button (إعادة التعيين إلى الافتراضي, 27 chars) fits or wraps to two lines on narrow screens; no ellipsis truncation.**
- [ ] Headings wrap. **Expected: dialog/page headings wrap, never ellipsis-truncate; `unsaved.cv_heading` Arabic (36 chars) displays in full.**
- [ ] Tab titles. **Expected: browser-tab truncation of the locked-name titles is acceptable and safe.**

## J. Accessibility spot checks

- [ ] Label-in-name. **Expected: pagination aria "Previous page" / السابق، الصفحة السابقة and "Next page" / التالي، الصفحة التالية start with the visible word.**
- [ ] Landmark kept. **Expected: `guide_article.toc_aria` still "Table of contents" / جدول المحتويات (Lead decision).**
- [ ] Icon-only controls named. **Expected: Open/Close menu, Account/Language menu, Show/Hide password, Clear search all have accessible names in EN and AR.**

## Sign-off

- [ ] All A–G checks pass; H–J pass for whatever surfaces are live. Any fail is flagged with key and expected vs actual, not silently overwritten.

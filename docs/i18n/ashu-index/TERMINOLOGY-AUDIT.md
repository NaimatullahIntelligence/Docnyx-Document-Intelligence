# Terminology consistency audit (draft) — DOCNYX — Documents Intelligence (Documents OS)

Audit of the v2 merge set (879 EN / 879 AR keys) against the glossary. Draft report only; no change applied. Decisions belong to Lead/Chaandni. Nothing published. Film paused. Exact name lock without full stop; approved copy locks preserved; no new claim.

Note on count: the v2 set contains 22 `term.*` glossary keys. This audit checks those 22, plus the related interface concepts that behave like terms (dashboard, guides, settings, sign in, create account, support, home).

## Glossary terms: consistent

Each glossary term is used with one EN word and one AR word throughout v2. No competing synonym was found for these concepts:

- Document / مستند — no وثيقة anywhere. File / ملف is kept distinct from document.
- Upload / رفع and Download / تنزيل — تحميل appears only for loading/reloading pages and content (12 keys, for example `aria.loading` جارٍ التحميل…), never for download. That separation is correct and worth keeping.
- Convert / تحويل, Extract / استخراج, Translate / ترجمة, Summary / ملخص, Template / قالب (no نموذج), Processing / معالجة.
- Invoice / فاتورة, Receipt / إيصال, Billing / الفوترة, Payment / الدفع, Subscription / اشتراك, Plan / خطة (no باقة), Upgrade / ترقية.
- Workspace / مساحة العمل (possessive مساحة عملك where grammar requires it), CV / السيرة الذاتية (no Latin "CV" inside Arabic strings; EN never uses "resume").
- OCR / التعرف الضوئي على الحروف (OCR), Test mode / وضع الاختبار.
- Dashboard / لوحة التحكم everywhere (لوحة المعلومات nowhere, after the earlier unify). Guides / الأدلة, singular الدليل. Settings / الإعدادات. Sign in / تسجيل الدخول (EN never "log in"). Create account / إنشاء حساب (EN never "sign up" or "register"). Support / الدعم.

## Inconsistencies to decide (draft proposals)

| Key | Current | Proposed | Reason |
| --- | --- | --- | --- |
| `about.cta_support_link` | الاتصال بالدعم | تواصل مع الدعم | Same EN "Contact support" has three AR forms; `system.contact_support` already uses the proposed form |
| `feedback.support_button` | التواصل مع الدعم | تواصل مع الدعم | Same as above; one form everywhere |
| `guide_article.back_link` | الرجوع إلى الأدلة | العودة إلى الأدلة | `guides.page_back_link` already uses العودة; one verb for "back" |
| `dashboard.action_convert_pdf`, `dashboard.recent_empty_button`, `about.cta_convert_button` | تحويل PDF | تحويل ملف PDF | `shortcuts.convert_label` and `checklist.step_convert_button` include ملف; fuller form matches glossary file/document distinction |
| `message.loading_upload` | جارٍ رفع الملف… | جارٍ رفع ملفك… | EN says "your file"; `converter.state_uploading` already matches |
| `billing.your_usage` | استخدامك الحالي | استخدامك | EN "Your usage" in both places; الحالي adds "current" that EN does not say. Or add "current" to EN instead — Lead's choice |
| `workspace.dropzone_choose_button` | EN "Choose file" | EN "Choose a file" | `aria.choose_file` already uses the fuller form; AR اختيار ملف identical |
| `system.go_home` | EN "Go to home" | EN "Go to home page" | `session.home_link` already uses the fuller form; AR identical |
| `account.language_arabic` | EN "Arabic" | EN "العربية" | Language names in their own language, as `appearance.language_arabic` and `language_region.language_arabic` already do |
| `support.topic_label` | الموضوع (EN "Topic") | التصنيف or keep | الموضوع also translates "Subject" (`support.label_subject`); if both fields appear together, AR users see the same label twice. Proposal only if the form shows both |
| `auth.verify_sent_heading` / `account.verify_email_link` | Both تحقق من بريدك الإلكتروني | Keep, or differentiate | EN distinguishes "Check your email" from "Verify your email"; AR does not. Flagging only; current AR is acceptable in both contexts |
| `term.limit` | حد الاستخدام (EN "Limit") | Keep, note only | In running copy the limit is always حد المستندات ("document limit"); the glossary term is broader. No conflict in v2, but worth a Lead note before plan copy is released |

## Differences that are role-based and should stay

These look like inconsistencies but follow the label's job; proposal is to keep both forms:

- Search: بحث for the button/verb, البحث for label/aria (`search.label`, `search.aria_label`, `shortcuts.search_label`).
- Upload/Download headings on the landing page use imperatives ارفع / نزّل (`landing.how_step1_heading`, `landing.how_step3_heading`); elsewhere noun forms رفع / تنزيل.
- Plan: خطة as term, الخطة as column/label (`billing_history.column_plan`, `invoice_detail.plan_label`). Same for Upgrade: ترقية / الترقية.
- Done: تم (`common.done`) versus اكتمل for a finished queue state (`upload_queue.state_done`).
- Build your CV: أنشئ سيرتك الذاتية as heading/step, إنشاء سيرتك الذاتية as action label (`dashboard.action_build_cv`).
- Close/Dismiss both إغلاق; Reset your password (heading) / Reset password (button) both إعادة تعيين كلمة المرور; Preview your CV / Preview of your CV both معاينة سيرتك الذاتية.
- PDF to DOCX converter capitalisation differs in EN headings only (`landing.feature_converter_heading` versus `converter.heading`); AR identical. Cosmetic; unify EN capitalisation if Lead prefers.

## Summary

- 22 glossary terms checked: all consistent in EN and AR, no competing synonyms.
- 12 decision rows above: 9 clear unifications, 3 flags for Lead (topic/subject label, check/verify email, limit term scope).
- Role-based differences listed so they are not "fixed" by mistake.
- No change applied; this report is draft.

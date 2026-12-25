# Conflicts and duplicate flags — final-only handoff

No duplicate keys exist in the master index: the builder asserts on duplicate keys, and all 2504 keys are unique. Nothing below was silently overwritten or merged; each item is flagged for Chaandni/Lead to decide at integration.

## A. Decisions needed before merge (copy-lock tension)

1. **Pricing surface is marked final, but the approved lock says no pricing section/claim yet.** 16 `pricing.*` keys are final (e.g. `pricing.heading`, `pricing.intro`, `pricing.comparison_heading`), plus `nav.pricing` and `landing.footer_pricing` ("Pricing" / "الأسعار"). They contain no prices, plan names or benefits, and the test-mode lines are included, but merging them would create a pricing surface. Flagged, not removed: Lead/Chaandni to decide whether to hold these 18 keys back with the placeholder pricing structure.
2. **Short name vs locked full name.** Most final strings use short "DOCNYX", consistent with lock 6C (first/hero full, later short). The full locked name **DOCNYX — Documents Intelligence (Documents OS)** (no full stop) appears in `product_definition.definition` and `checklist.intro`. Older taglines `seo.home_title` / `social.title` ("DOCNYX — Documents in Arabic and English") and `landing.footer_line` / `nav.footer_line` ("DOCNYX — documents in Arabic and English.") predate the definition lock; flagged for Lead to confirm or replace, not rewritten here.
3. **SEO/system titles are asymmetric.** 8 final keys (`seo.converter_title`, `seo.cv_builder_title`, `seo.guides_title`, `seo.workspace_title`, `system.not_found_title`, `system.server_error_title`, `system.offline_title`, `system.access_denied_title`) have a bilingual EN string but AR = "DOCNYX" only. If the repo expects per-language titles, these need a decision; they were not altered.
4. **Dashboard term in Arabic is inconsistent.** `checkout.success_button` uses "لوحة التحكم" while `shortcuts.dashboard_label` and `checklist.all_done_button` use "لوحة المعلومات" for the same EN "Go to dashboard". One should win at integration.

## B. Same English, different Arabic (within the 897 final keys)

Mostly noun/verb or definite-article context differences; flagged so integration does not dedupe by English text.

- "Done"
  - `common.done` — تم
  - `upload_queue.state_done` — اكتمل
- "Upgrade"
  - `common.upgrade` — الترقية
  - `term.upgrade` — ترقية
- "Search"
  - `common.search` — بحث
  - `search.label` — البحث
  - `search.button` — بحث
  - `search.aria_label` — البحث
  - `shortcuts.search_label` — البحث
- "Upload"
  - `term.upload` — رفع
  - `landing.how_step1_heading` — ارفع
- "Download"
  - `term.download` — تنزيل
  - `landing.how_step3_heading` — نزّل
  - `workspace.action_download` — تنزيل
  - `document_detail.action_download` — تنزيل
  - `upload_queue.download_button` — تنزيل
  - `export.heading` — تنزيل
- "Plan"
  - `term.plan` — خطة
  - `billing_history.column_plan` — الخطة
  - `invoice_detail.plan_label` — الخطة
- "Your usage"
  - `billing.your_usage` — استخدامك الحالي
  - `dashboard.usage_heading` — استخدامك
- "Uploading your file…"
  - `message.loading_upload` — جارٍ رفع الملف…
  - `converter.state_uploading` — جارٍ رفع ملفك…
- "Build your CV"
  - `onboarding.cv_heading` — أنشئ سيرتك الذاتية
  - `dashboard.action_build_cv` — إنشاء سيرتك الذاتية
  - `checklist.step_cv` — أنشئ سيرتك الذاتية
- "Contact support"
  - `system.contact_support` — تواصل مع الدعم
  - `about.cta_support_link` — الاتصال بالدعم
  - `feedback.support_button` — التواصل مع الدعم
- "Back to guides"
  - `guides.page_back_link` — العودة إلى الأدلة
  - `guide_article.back_link` — الرجوع إلى الأدلة
- "Convert a PDF"
  - `dashboard.action_convert_pdf` — تحويل PDF
  - `dashboard.recent_empty_button` — تحويل PDF
  - `about.cta_convert_button` — تحويل PDF
  - `shortcuts.convert_label` — تحويل ملف PDF
  - `checklist.step_convert_button` — تحويل ملف PDF
- "Go to dashboard"
  - `checkout.success_button` — الذهاب إلى لوحة التحكم
  - `shortcuts.dashboard_label` — الذهاب إلى لوحة المعلومات
  - `checklist.all_done_button` — الذهاب إلى لوحة المعلومات

## C. Same Arabic, different English (within the 897 final keys)


- "إغلاق"
  - `common.close` — Close
  - `common.dismiss` — Dismiss
  - `undo.dismiss_button` — Dismiss
  - `shortcuts.close_button` — Close
  - `checklist.dismiss_button` — Dismiss
- "لم يكتمل الرفع. يرجى المحاولة مرة أخرى."
  - `message.error_upload_failed` — The upload didn't finish. Please try again.
  - `toast.upload_failed` — Upload didn't finish. Please try again.
- "اختيار ملف"
  - `aria.choose_file` — Choose a file
  - `workspace.dropzone_choose_button` — Choose file
- "DOCNYX"
  - `seo.converter_title` — Convert PDF to DOCX Online | DOCNYX | تحويل PDF إلى DOCX عبر الإنترنت
  - `seo.cv_builder_title` — CV Builder in Arabic and English | DOCNYX | منشئ السيرة الذاتية بالعربية والإنجليزية
  - `seo.guides_title` — Guides | DOCNYX | الأدلة
  - `seo.workspace_title` — Your Workspace | DOCNYX | مساحة عملك
  - `system.not_found_title` — Page not found | DOCNYX | الصفحة غير موجودة
  - `system.server_error_title` — Something went wrong | DOCNYX | حدث خطأ ما
  - `system.offline_title` — You're offline | DOCNYX | أنت غير متصل
  - `system.access_denied_title` — Sign in required | DOCNYX | تسجيل الدخول مطلوب
- "الذهاب إلى الصفحة الرئيسية"
  - `system.go_home` — Go to home
  - `session.home_link` — Go to home page
- "محوّل PDF إلى DOCX"
  - `landing.feature_converter_heading` — PDF to DOCX converter
  - `converter.heading` — PDF to DOCX Converter
  - `about.tool_converter_heading` — PDF to DOCX Converter
- "إعادة تعيين كلمة المرور"
  - `auth.reset_heading` — Reset your password
  - `auth.reset_button` — Reset password
- "تحقق من بريدك الإلكتروني"
  - `auth.verify_sent_heading` — Check your email
  - `account.verify_email_link` — Verify your email
- "الموضوع"
  - `support.label_subject` — Subject
  - `support.topic_label` — Topic
- "العربية"
  - `account.language_arabic` — Arabic
  - `appearance.language_arabic` — العربية
  - `language_region.language_arabic` — العربية
- "معاينة سيرتك الذاتية"
  - `cv_preview.heading` — Preview your CV
  - `cv_preview.aria_preview` — Preview of your CV
- "اكتمل"
  - `upload_queue.state_done` — Done
  - `checklist.completed_label` — Completed

## D. Exact duplicate EN+AR pairs under different keys (113 groups)

These are intentional context keys (common.* plus surface-specific keys) with identical wording. Listed so Chaandni can map them to existing repo keys instead of creating duplicates; none were merged or dropped.

- "Get started" / "ابدأ الآن" — `common.get_started`, `landing.hero_cta_primary`, `landing.final_cta_button`, `pricing.cta_button`, `about.cta_heading`, `checklist.heading`
- "Cancel" / "إلغاء" — `common.cancel`, `workspace.delete_dialog_cancel`, `document_detail.delete_cancel`, `bulk.cancel_button`, `print.cancel_button`, `duplicate.cancel_button`, `export.cancel_button`
- "Save" / "حفظ" — `common.save`, `workspace.rename_dialog_save`, `document_detail.rename_save`, `cv_preview.rename_save`, `shortcuts.save_label`
- "Delete" / "حذف" — `common.delete`, `workspace.action_delete`, `workspace.delete_dialog_confirm`, `document_detail.action_delete`, `document_detail.delete_confirm`
- "Next" / "التالي" — `common.next`, `pagination.next_button`
- "Back" / "رجوع" — `common.back`, `print.back_button`
- "Skip for now" / "تخطَّ الآن" — `common.skip_for_now`, `checklist.skip_button`
- "Close" / "إغلاق" — `common.close`, `shortcuts.close_button`
- "Dismiss" / "إغلاق" — `common.dismiss`, `undo.dismiss_button`, `checklist.dismiss_button`
- "Settings" / "الإعدادات" — `common.settings`, `settings.title`
- "Language" / "اللغة" — `common.language`, `settings.language_heading`, `cv.field_language`, `nav.language_label`, `appearance.language_label`, `language_region.language_label`
- "Account" / "الحساب" — `common.account`, `settings.account_heading`, `support.topic_account`, `nav.account`
- "Search" / "بحث" — `common.search`, `search.button`
- "Document" / "مستند" — `term.document`, `filetype.document`
- "Download" / "تنزيل" — `term.download`, `workspace.action_download`, `document_detail.action_download`, `upload_queue.download_button`, `export.heading`
- "Invoice" / "فاتورة" — `term.invoice`, `invoice.title`, `filetype.invoice`
- "Workspace" / "مساحة العمل" — `term.workspace`, `guides.category_workspace`, `support.topic_workspace`, `nav.workspace`, `about.tool_workspace_heading`
- "CV" / "السيرة الذاتية" — `term.cv`, `filetype.cv`
- "Billing" / "الفوترة" — `term.billing`, `guides.category_billing`, `support.topic_billing`
- "Payment" / "الدفع" — `term.payment`, `checkout.payment_heading`
- "Test mode" / "وضع الاختبار" — `term.test_mode`, `checkout.test_mode_heading`
- "Current plan" / "الخطة الحالية" — `billing.current_plan`, `pricing.current_plan_badge`
- "Manage plan" / "إدارة الخطة" — `billing.manage_plan`, `billing_history.manage_plan_link`
- "You've reached your document limit." / "لقد وصلت إلى حد المستندات." — `billing.limit_reached_title`, `toast.limit_reached`
- "Test mode: no real charge will be made." / "وضع الاختبار: لن يتم خصم أي مبلغ حقيقي." — `billing.test_mode_notice`, `pricing.footer_test_mode`
- "Invoice number" / "رقم الفاتورة" — `invoice.number`, `billing_history.column_invoice_number`, `invoice_detail.number_label`
- "Billed to" / "تُفوتر إلى" — `invoice.billed_to`, `invoice_detail.billed_to_label`
- "Description" / "الوصف" — `invoice.description`, `invoice_detail.description_label`
- "Amount" / "المبلغ" — `invoice.amount`, `billing_history.column_amount`, `invoice_detail.amount_label`
- "Total" / "الإجمالي" — `invoice.total`, `invoice_detail.total_label`
- "Status" / "الحالة" — `invoice.status`, `billing_history.column_status`, `invoice_detail.status_label`
- "Almost done…" / "أوشك على الانتهاء…" — `message.loading_almost_done`, `converter.state_almost_done`
- "Find your documents together in your workspace." / "اعثر على مستنداتك معًا في مساحة عملك." — `onboarding.workspace_body`, `landing.feature_workspace_body`
- "Build your CV" / "أنشئ سيرتك الذاتية" — `onboarding.cv_heading`, `checklist.step_cv`
- "Will I be charged in test mode?" / "هل سيتم خصم مبلغ مني في وضع الاختبار؟" — `faq.test_mode_charge_question`, `pricing.faq_test_mode_question`
- "Main navigation" / "التنقل الرئيسي" — `aria.main_navigation`, `nav.aria_main_navigation`, `aria_labels.nav_main`
- "Open menu" / "فتح القائمة" — `aria.open_menu`, `nav.aria_open_menu`, `aria_labels.nav_open_menu`
- "Close menu" / "إغلاق القائمة" — `aria.close_menu`, `nav.aria_close_menu`, `aria_labels.nav_close_menu`
- "Upload a document" / "رفع مستند" — `aria.upload_document`, `workspace.dropzone_heading`, `workspace.empty_button`, `shortcuts.upload_label`
- "Search documents" / "البحث في المستندات" — `aria.search_documents`, `search.workspace_label`
- "Clear search" / "مسح البحث" — `aria.clear_search`, `guides.empty_search_clear`, `search.aria_clear`, `search.clear_button`
- "Email address" / "البريد الإلكتروني" — `form.email`, `cv.field_email`, `support.label_email`, `account.label_email`
- "you@example.com" / "you@example.com" — `form.email_placeholder`, `cv.placeholder_email`
- "Password" / "كلمة المرور" — `form.password`, `account.password_heading`
- "Search documents…" / "ابحث في المستندات…" — `form.search_placeholder`, `search.workspace_placeholder`
- "Sign in" / "تسجيل الدخول" — `form.sign_in`, `system.sign_in`, `landing.footer_sign_in`, `auth.sign_in_button`, `auth.create_sign_in_link`, `nav.sign_in`
- "Create account" / "إنشاء حساب" — `form.sign_up`, `system.create_account`, `auth.sign_in_create_link`, `auth.create_button`, `nav.create_account`
- "Forgot your password?" / "نسيت كلمة المرور؟" — `form.forgot_password`, `auth.forgot_heading`
- "Save changes" / "حفظ التغييرات" — `form.save_changes`, `account.save_button`, `unsaved.save_button`, `appearance.save_button`
- "Upload complete." / "اكتمل الرفع." — `status.upload_complete`, `toast.upload_complete`
- "Conversion complete. Your DOCX file is ready to download." / "اكتمل التحويل. ملف DOCX جاهز للتنزيل." — `status.conversion_complete`, `converter.aria_state_complete`
- "Document deleted." / "تم حذف المستند." — `status.document_deleted`, `document_detail.delete_success`
- "DOCNYX — Documents in Arabic and English" / "DOCNYX — مستندات بالعربية والإنجليزية" — `seo.home_title`, `social.title`
- "Changes saved." / "تم حفظ التغييرات." — `toast.changes_saved`, `unsaved.saved`
- "Change password" / "تغيير كلمة المرور" — `settings.change_password`, `account.password_change_link`
- "Try again" / "حاول مرة أخرى" — `system.try_again`, `converter.error_try_again_button`, `checkout.failure_retry_button`, `upload_queue.retry_button`, `export.retry_button`
- "Remove" / "إزالة" — `cv.action_remove_entry`, `upload_queue.remove_button`
- "What you can do with DOCNYX" / "ما يمكنك فعله مع DOCNYX" — `landing.features_heading`, `about.what_heading`
- "CV Builder" / "منشئ السيرة الذاتية" — `landing.feature_cv_heading`, `guides.category_cv_builder`, `support.topic_cv_builder`, `nav.cv_builder`, `about.tool_cv_heading`
- "Arabic and English" / "العربية والإنجليزية" — `landing.feature_languages_heading`, `about.languages_heading`
- "Browse guides" / "تصفح الأدلة" — `landing.guides_cta`, `dashboard.action_browse_guides`, `support.guides_link`, `about.cta_guides_button`, `checklist.step_guide_button`
- "DOCNYX — documents in Arabic and English." / "DOCNYX — مستندات بالعربية والإنجليزية." — `landing.footer_line`, `nav.footer_line`
- "Guides" / "الأدلة" — `landing.footer_guides`, `guides.index_heading`, `nav.guides`, `about.tool_guides_heading`, `guide_article.breadcrumb_guides`
- "Pricing" / "الأسعار" — `landing.footer_pricing`, `nav.pricing`
- "Short, step-by-step guides for every DOCNYX tool." / "أدلة قصيرة خطوة بخطوة لكل أداة في DOCNYX." — `guides.index_intro`, `about.tool_guides_body`
- "Search guides" / "البحث في الأدلة" — `guides.search_label`, `search.guides_label`, `guide_article.search_guides_button`
- "Search guides…" / "ابحث في الأدلة…" — `guides.search_placeholder`, `search.guides_placeholder`
- "Converter" / "المحوّل" — `guides.category_converter`, `support.topic_converter`, `nav.converter`
- "On this page" / "في هذه الصفحة" — `guides.page_contents_heading`, `guide_article.on_this_page`
- "Previous guide" / "الدليل السابق" — `guides.page_previous`, `guide_article.previous_button`
- "Next guide" / "الدليل التالي" — `guides.page_next`, `guide_article.next_button`
- "Related guides" / "أدلة ذات صلة" — `guides.page_related_heading`, `guide_article.related_heading`
- "Rename" / "إعادة تسمية" — `workspace.action_rename`, `document_detail.action_rename`
- "Delete this document?" / "حذف هذا المستند؟" — `workspace.delete_dialog_heading`, `document_detail.delete_heading`
- "Rename document" / "إعادة تسمية المستند" — `workspace.rename_dialog_heading`, `document_detail.rename_heading`
- "PDF to DOCX Converter" / "محوّل PDF إلى DOCX" — `converter.heading`, `about.tool_converter_heading`
- "Upload a PDF and download it as an editable DOCX file." / "ارفع ملف PDF ونزّله كملف DOCX قابل للتحرير." — `converter.intro`, `about.tool_converter_body`
- "Please check the converted file, especially tables and formatting, and make any corrections you need." / "تحقق من الملف المحوّل، خاصة الجداول والتنسيق، وأجرِ أي تصحيحات تحتاجها." — `converter.guidance_body`, `document_detail.guidance_body`
- "Convert a PDF" / "تحويل PDF" — `dashboard.action_convert_pdf`, `dashboard.recent_empty_button`, `about.cta_convert_button`
- "Turn a PDF into an editable DOCX file." / "حوّل ملف PDF إلى ملف DOCX قابل للتحرير." — `dashboard.action_convert_pdf_body`, `checklist.step_convert_hint`
- "Open workspace" / "فتح مساحة العمل" — `dashboard.action_open_workspace`, `checklist.step_workspace_button`
- "Find your documents together in one place." / "اعثر على مستنداتك معًا في مكان واحد." — `dashboard.action_open_workspace_body`, `about.tool_workspace_body`
- "Short, step-by-step help for every tool." / "مساعدة قصيرة خطوة بخطوة لكل أداة." — `dashboard.action_browse_guides_body`, `checklist.step_guide_hint`
- "Invoices" / "الفواتير" — `billing_history.heading`, `nav.invoices`
- "Date" / "التاريخ" — `billing_history.column_date`, `invoice_detail.date_label`
- "Plan" / "الخطة" — `billing_history.column_plan`, `invoice_detail.plan_label`
- "Download invoice" / "تنزيل الفاتورة" — `billing_history.download_button`, `invoice_detail.download_button`
- "Support" / "الدعم" — `support.heading`, `nav.support`, `nav.footer_support_heading`
- "Contact us" / "اتصل بنا" — `support.form_heading`, `nav.footer_contact`
- "Your name" / "اسمك" — `support.label_name`, `support.placeholder_name`
- "Sending…" / "جارٍ الإرسال…" — `support.sending`, `feedback.sending`
- "English" / "English" — `account.language_english`, `appearance.language_english`, `language_region.language_english`
- "We couldn't save your changes. Please try again." / "تعذّر حفظ تغييراتك. حاول مرة أخرى." — `account.save_error`, `unsaved.save_failed`
- "Sign out" / "تسجيل الخروج" — `account.sign_out_button`, `nav.sign_out`
- "Home" / "الرئيسية" — `nav.home`, `aria_labels.breadcrumb_home`
- "Account menu" / "قائمة الحساب" — `nav.account_menu_label`, `aria_labels.nav_account_menu`
- "Search" / "البحث" — `search.label`, `search.aria_label`, `shortcuts.search_label`
- "Loading preview…" / "جارٍ تحميل المعاينة…" — `document_detail.preview_loading`, `cv_preview.preview_loading`
- "Print" / "طباعة" — `cv_preview.print_button`, `print.heading`, `print.print_button`
- "Preparing your download…" / "جارٍ تجهيز التنزيل…" — `cv_preview.exporting`, `bulk.downloading`
- "First page" / "الصفحة الأولى" — `pagination.first_button`, `aria_labels.pagination_first`
- "Last page" / "الصفحة الأخيرة" — `pagination.last_button`, `aria_labels.pagination_last`
- "Pagination" / "التنقل بين الصفحات" — `pagination.aria_pagination`, `aria_labels.pagination_nav`
- "Saving…" / "جارٍ الحفظ…" — `unsaved.saving`, `language_region.saving`, `accessibility.saving`
- "Keyboard shortcuts" / "اختصارات لوحة المفاتيح" — `shortcuts.heading`, `shortcuts.open_button`
- "Convert a PDF" / "تحويل ملف PDF" — `shortcuts.convert_label`, `checklist.step_convert_button`
- "Go to dashboard" / "الذهاب إلى لوحة المعلومات" — `shortcuts.dashboard_label`, `checklist.all_done_button`
- "Table of contents" / "جدول المحتويات" — `guide_article.toc_heading`, `guide_article.toc_aria`
- "العربية" / "العربية" — `appearance.language_arabic`, `language_region.language_arabic`
- "Text size" / "حجم النص" — `appearance.text_size_label`, `accessibility.text_size_label`
- "Save settings" / "حفظ الإعدادات" — `language_region.save_button`, `accessibility.save_button`
- "Settings saved." / "تم حفظ الإعدادات." — `language_region.saved_message`, `accessibility.saved_message`
- "We couldn't save your settings. Please try again." / "تعذّر حفظ إعداداتك. حاول مرة أخرى." — `language_region.failed`, `accessibility.failed`

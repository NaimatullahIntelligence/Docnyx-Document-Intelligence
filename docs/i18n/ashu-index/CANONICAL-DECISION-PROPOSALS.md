# Canonical mapping — decision-ready proposals (draft) — DOCNYX — Documents Intelligence (Documents OS)

180 alias keys from `canonical-mapping.json` sorted into decision groups, checked against the v8 merge set: every alias is still string-identical to its canonical in EN and AR (no stale mapping after v3–v8). Draft report only; no key deleted or merged. Nothing published. Film paused. Exact name lock without full stop; approved copy locks preserved; no new claim.

## Summary

| Group | Alias keys | Recommendation |
| --- | --- | --- |
| A. Safe to alias | 130 | Approve: point alias at canonical |
| B. Aria/context | 21 | Keep separate keys |
| C. Heading vs label/button role | 24 | Keep separate, or alias only if Chaandni accepts role mixing |
| D. Channel (toast/message/status) | 4 | Keep separate; channels were split deliberately |
| E. SEO/social title | 1 | Keep separate; different surfaces, same locked name |

If Lead approves Group A only, 130 alias keys resolve to canonical keys and the dictionary shrinks by that many entries with zero wording change. Groups B–E (50 keys) stay as context keys.


## A. Safe to alias — approve (130 keys)

Visible label/button/link aliases whose canonical is the same role (`common.*`, `term.*`, `form.*` or the most general surface key). Example: `landing.hero_cta_primary` and `landing.final_cta_button` → `common.get_started` ("Get started" / ابدأ الآن); `workspace.delete_dialog_cancel` → `common.cancel`. Aliasing changes no wording in either language; future wording edits then happen once, in the canonical key.

| Alias | Canonical | EN | AR |
| --- | --- | --- | --- |
| `about.cta_convert_button` | `dashboard.action_convert_pdf` | Convert a PDF | تحويل ملف PDF |
| `about.cta_guides_button` | `dashboard.action_browse_guides` | Browse guides | تصفح الأدلة |
| `about.languages_heading` | `landing.feature_languages_heading` | Arabic and English | العربية والإنجليزية |
| `about.tool_converter_body` | `converter.intro` | Upload a PDF and download it as an editable DOCX file. | ارفع ملف PDF ونزّله كملف DOCX قابل للتحرير. |
| `about.tool_converter_heading` | `converter.heading` | PDF to DOCX converter | محوّل PDF إلى DOCX |
| `about.tool_guides_body` | `guides.index_intro` | Short, step-by-step guides for every DOCNYX tool. | أدلة قصيرة خطوة بخطوة لكل أداة في DOCNYX. |
| `about.tool_workspace_body` | `dashboard.action_open_workspace_body` | Find your documents together in one place. | اعثر على مستنداتك معًا في مكان واحد. |
| `about.what_heading` | `landing.features_heading` | What you can do with DOCNYX | ما يمكنك فعله مع DOCNYX |
| `accessibility.failed` | `language_region.failed` | We couldn't save your settings. Please try again. | تعذّر حفظ إعداداتك. حاول مرة أخرى. |
| `accessibility.save_button` | `language_region.save_button` | Save settings | حفظ الإعدادات |
| `accessibility.saved_message` | `language_region.saved_message` | Settings saved. | تم حفظ الإعدادات. |
| `accessibility.saving` | `unsaved.saving` | Saving… | جارٍ الحفظ… |
| `accessibility.text_size_label` | `appearance.text_size_label` | Text size | حجم النص |
| `account.label_email` | `form.email` | Email address | البريد الإلكتروني |
| `account.save_button` | `form.save_changes` | Save changes | حفظ التغييرات |
| `account.sign_out_button` | `nav.sign_out` | Sign out | تسجيل الخروج |
| `appearance.language_english` | `account.language_english` | English | English |
| `appearance.language_label` | `common.language` | Language | اللغة |
| `appearance.save_button` | `form.save_changes` | Save changes | حفظ التغييرات |
| `auth.create_button` | `form.sign_up` | Create account | إنشاء حساب |
| `auth.create_sign_in_link` | `form.sign_in` | Sign in | تسجيل الدخول |
| `auth.sign_in_button` | `form.sign_in` | Sign in | تسجيل الدخول |
| `auth.sign_in_create_link` | `form.sign_up` | Create account | إنشاء حساب |
| `billing_history.column_amount` | `invoice.amount` | Amount | المبلغ |
| `billing_history.column_invoice_number` | `invoice.number` | Invoice number | رقم الفاتورة |
| `billing_history.column_status` | `invoice.status` | Status | الحالة |
| `billing_history.manage_plan_link` | `billing.manage_plan` | Manage plan | إدارة الخطة |
| `bulk.cancel_button` | `common.cancel` | Cancel | إلغاء |
| `bulk.downloading` | `cv_preview.exporting` | Preparing your download… | جارٍ تجهيز التنزيل… |
| `checklist.all_done_button` | `checkout.success_button` | Go to dashboard | الذهاب إلى لوحة التحكم |
| `checklist.dismiss_button` | `common.dismiss` | Dismiss | إغلاق |
| `checklist.skip_button` | `common.skip_for_now` | Skip for now | تخطَّ الآن |
| `checklist.step_convert_hint` | `dashboard.action_convert_pdf_body` | Turn a PDF into an editable DOCX file. | حوّل ملف PDF إلى ملف DOCX قابل للتحرير. |
| `checklist.step_guide_button` | `dashboard.action_browse_guides` | Browse guides | تصفح الأدلة |
| `checklist.step_guide_hint` | `dashboard.action_browse_guides_body` | Short, step-by-step help for every tool. | مساعدة قصيرة خطوة بخطوة لكل أداة. |
| `checklist.step_workspace_button` | `dashboard.action_open_workspace` | Open workspace | فتح مساحة العمل |
| `checkout.failure_retry_button` | `converter.error_try_again_button` | Try again | حاول مرة أخرى |
| `cv.field_email` | `form.email` | Email address | البريد الإلكتروني |
| `cv.field_language` | `common.language` | Language | اللغة |
| `cv.placeholder_email` | `form.email_placeholder` | you@example.com | you@example.com |
| `cv_preview.preview_loading` | `document_detail.preview_loading` | Loading preview… | جارٍ تحميل المعاينة… |
| `cv_preview.rename_save` | `common.save` | Save | حفظ |
| `dashboard.recent_empty_button` | `dashboard.action_convert_pdf` | Convert a PDF | تحويل ملف PDF |
| `document_detail.action_delete` | `common.delete` | Delete | حذف |
| `document_detail.action_download` | `term.download` | Download | تنزيل |
| `document_detail.action_rename` | `workspace.action_rename` | Rename | إعادة تسمية |
| `document_detail.delete_cancel` | `common.cancel` | Cancel | إلغاء |
| `document_detail.delete_confirm` | `common.delete` | Delete | حذف |
| `document_detail.delete_heading` | `workspace.delete_dialog_heading` | Delete this document? | حذف هذا المستند؟ |
| `document_detail.delete_success` | `status.document_deleted` | Document deleted. | تم حذف المستند. |
| `document_detail.guidance_body` | `converter.guidance_body` | Please check the converted file, especially tables and formatting, and make any corrections you need. | تحقق من الملف المحوّل، خاصة الجداول والتنسيق، وأجرِ أي تصحيحات تحتاجها. |
| `document_detail.rename_heading` | `workspace.rename_dialog_heading` | Rename document | إعادة تسمية المستند |
| `document_detail.rename_save` | `common.save` | Save | حفظ |
| `duplicate.cancel_button` | `common.cancel` | Cancel | إلغاء |
| `export.cancel_button` | `common.cancel` | Cancel | إلغاء |
| `export.retry_button` | `converter.error_try_again_button` | Try again | حاول مرة أخرى |
| `feedback.sending` | `support.sending` | Sending… | جارٍ الإرسال… |
| `filetype.cv` | `term.cv` | CV | السيرة الذاتية |
| `filetype.document` | `term.document` | Document | مستند |
| `filetype.invoice` | `term.invoice` | Invoice | فاتورة |
| `guide_article.breadcrumb_guides` | `nav.guides` | Guides | الأدلة |
| `guide_article.next_button` | `guides.page_next` | Next guide | الدليل التالي |
| `guide_article.previous_button` | `guides.page_previous` | Previous guide | الدليل السابق |
| `guide_article.related_heading` | `guides.page_related_heading` | Related guides | أدلة ذات صلة |
| `guide_article.search_guides_button` | `guides.search_label` | Search guides | البحث في الأدلة |
| `guides.category_billing` | `term.billing` | Billing | الفوترة |
| `guides.category_converter` | `nav.converter` | Converter | المحوّل |
| `guides.category_cv_builder` | `nav.cv_builder` | CV Builder | منشئ السيرة الذاتية |
| `guides.category_workspace` | `term.workspace` | Workspace | مساحة العمل |
| `invoice_detail.amount_label` | `invoice.amount` | Amount | المبلغ |
| `invoice_detail.billed_to_label` | `invoice.billed_to` | Billed to | تُفوتر إلى |
| `invoice_detail.date_label` | `billing_history.column_date` | Date | التاريخ |
| `invoice_detail.description_label` | `invoice.description` | Description | الوصف |
| `invoice_detail.download_button` | `billing_history.download_button` | Download invoice | تنزيل الفاتورة |
| `invoice_detail.number_label` | `invoice.number` | Invoice number | رقم الفاتورة |
| `invoice_detail.plan_label` | `billing_history.column_plan` | Plan | الخطة |
| `invoice_detail.status_label` | `invoice.status` | Status | الحالة |
| `invoice_detail.total_label` | `invoice.total` | Total | الإجمالي |
| `landing.final_cta_button` | `common.get_started` | Get started | ابدأ الآن |
| `landing.footer_guides` | `nav.guides` | Guides | الأدلة |
| `landing.footer_line` | `nav.footer_line` | DOCNYX — Documents Intelligence (Documents OS), in Arabic and English. | DOCNYX — ذكاء المستندات (نظام تشغيل المستندات)، بالعربية والإنجليزية. |
| `landing.footer_sign_in` | `form.sign_in` | Sign in | تسجيل الدخول |
| `landing.guides_cta` | `dashboard.action_browse_guides` | Browse guides | تصفح الأدلة |
| `landing.hero_cta_primary` | `common.get_started` | Get started | ابدأ الآن |
| `language_region.language_arabic` | `appearance.language_arabic` | العربية | العربية |
| `language_region.language_english` | `account.language_english` | English | English |
| `language_region.language_label` | `common.language` | Language | اللغة |
| `language_region.saving` | `unsaved.saving` | Saving… | جارٍ الحفظ… |
| `nav.account` | `common.account` | Account | الحساب |
| `nav.create_account` | `form.sign_up` | Create account | إنشاء حساب |
| `nav.language_label` | `common.language` | Language | اللغة |
| `nav.sign_in` | `form.sign_in` | Sign in | تسجيل الدخول |
| `nav.workspace` | `term.workspace` | Workspace | مساحة العمل |
| `onboarding.workspace_body` | `landing.feature_workspace_body` | Find your documents together in your workspace. | اعثر على مستنداتك معًا في مساحة عملك. |
| `pagination.next_button` | `common.next` | Next | التالي |
| `print.back_button` | `common.back` | Back | رجوع |
| `print.cancel_button` | `common.cancel` | Cancel | إلغاء |
| `print.print_button` | `cv_preview.print_button` | Print | طباعة |
| `search.button` | `common.search` | Search | بحث |
| `search.guides_label` | `guides.search_label` | Search guides | البحث في الأدلة |
| `search.guides_placeholder` | `guides.search_placeholder` | Search guides… | ابحث في الأدلة… |
| `search.workspace_placeholder` | `form.search_placeholder` | Search documents… | ابحث في المستندات… |
| `settings.change_password` | `account.password_change_link` | Change password | تغيير كلمة المرور |
| `shortcuts.close_button` | `common.close` | Close | إغلاق |
| `shortcuts.convert_label` | `checklist.step_convert_button` | Convert a PDF | تحويل ملف PDF |
| `shortcuts.dashboard_label` | `checkout.success_button` | Go to dashboard | الذهاب إلى لوحة التحكم |
| `shortcuts.save_label` | `common.save` | Save | حفظ |
| `shortcuts.search_label` | `search.label` | Search | البحث |
| `support.guides_link` | `dashboard.action_browse_guides` | Browse guides | تصفح الأدلة |
| `support.label_email` | `form.email` | Email address | البريد الإلكتروني |
| `support.placeholder_name` | `support.label_name` | Your name | اسمك |
| `support.topic_account` | `common.account` | Account | الحساب |
| `support.topic_billing` | `term.billing` | Billing | الفوترة |
| `support.topic_converter` | `nav.converter` | Converter | المحوّل |
| `support.topic_cv_builder` | `nav.cv_builder` | CV Builder | منشئ السيرة الذاتية |
| `support.topic_workspace` | `term.workspace` | Workspace | مساحة العمل |
| `system.create_account` | `form.sign_up` | Create account | إنشاء حساب |
| `system.sign_in` | `form.sign_in` | Sign in | تسجيل الدخول |
| `system.try_again` | `converter.error_try_again_button` | Try again | حاول مرة أخرى |
| `undo.dismiss_button` | `common.dismiss` | Dismiss | إغلاق |
| `unsaved.save_button` | `form.save_changes` | Save changes | حفظ التغييرات |
| `unsaved.save_failed` | `account.save_error` | We couldn't save your changes. Please try again. | تعذّر حفظ تغييراتك. حاول مرة أخرى. |
| `upload_queue.download_button` | `term.download` | Download | تنزيل |
| `upload_queue.remove_button` | `cv.action_remove_entry` | Remove | إزالة |
| `upload_queue.retry_button` | `converter.error_try_again_button` | Try again | حاول مرة أخرى |
| `workspace.action_delete` | `common.delete` | Delete | حذف |
| `workspace.action_download` | `term.download` | Download | تنزيل |
| `workspace.delete_dialog_cancel` | `common.cancel` | Cancel | إلغاء |
| `workspace.delete_dialog_confirm` | `common.delete` | Delete | حذف |
| `workspace.rename_dialog_save` | `common.save` | Save | حفظ |

## B. Aria/context — keep separate (21 keys)

Aria-label aliases, including the Stage 5R `aria_labels.*` keys. Example: `nav.aria_open_menu` and `aria_labels.nav_open_menu` → `aria.open_menu` ("Open menu" / فتح القائمة). Screen-reader names may need to diverge from each other or from visible labels later (the aria audit already changed 7 such labels independently), so each surface keeps its own key. Cost is a few duplicate strings; benefit is no forced coupling.

| Alias | Canonical | EN | AR |
| --- | --- | --- | --- |
| `aria_labels.breadcrumb_home` | `nav.home` | Home | الرئيسية |
| `aria_labels.nav_account_menu` | `nav.account_menu_label` | Account menu | قائمة الحساب |
| `aria_labels.nav_close_menu` | `aria.close_menu` | Close menu | إغلاق القائمة |
| `aria_labels.nav_main` | `aria.main_navigation` | Main navigation | التنقل الرئيسي |
| `aria_labels.nav_open_menu` | `aria.open_menu` | Open menu | فتح القائمة |
| `guide_article.toc_aria` | `guide_article.toc_heading` | Table of contents | جدول المحتويات |
| `guides.empty_search_clear` | `aria.clear_search` | Clear search | مسح البحث |
| `nav.aria_close_menu` | `aria.close_menu` | Close menu | إغلاق القائمة |
| `nav.aria_main_navigation` | `aria.main_navigation` | Main navigation | التنقل الرئيسي |
| `nav.aria_open_menu` | `aria.open_menu` | Open menu | فتح القائمة |
| `pagination.aria_pagination` | `aria_labels.pagination_nav` | Pagination | التنقل بين الصفحات |
| `pagination.first_button` | `aria_labels.pagination_first` | First page | الصفحة الأولى |
| `pagination.last_button` | `aria_labels.pagination_last` | Last page | الصفحة الأخيرة |
| `search.aria_clear` | `aria.clear_search` | Clear search | مسح البحث |
| `search.aria_label` | `search.label` | Search | البحث |
| `search.clear_button` | `aria.clear_search` | Clear search | مسح البحث |
| `search.workspace_label` | `aria.search_documents` | Search documents | البحث في المستندات |
| `shortcuts.upload_label` | `aria.upload_document` | Upload a document | رفع مستند |
| `status.conversion_complete` | `converter.aria_state_complete` | Conversion complete. Your DOCX file is ready to download. | اكتمل التحويل. ملف DOCX جاهز للتنزيل. |
| `workspace.dropzone_heading` | `aria.upload_document` | Upload a document | رفع مستند |
| `workspace.empty_button` | `aria.upload_document` | Upload a document | رفع مستند |

## C. Heading vs label/button role — keep separate (or accept role mixing) (24 keys)

Alias is a heading/title while the canonical is a label/button word, or the reverse. Example: `about.cta_heading` and `checklist.heading` → `common.get_started`; `settings.title` → `common.settings`. Strings are identical today, but headings and buttons are edited for different reasons (length, tone, capitalisation), and a heading pointing at a button key reads confusingly in code. Recommendation: keep separate. If Chaandni prefers maximum deduplication, these are still safe to alias mechanically; it is a code-readability choice, not a copy risk.

| Alias | Canonical | EN | AR |
| --- | --- | --- | --- |
| `about.cta_heading` | `common.get_started` | Get started | ابدأ الآن |
| `about.tool_cv_heading` | `nav.cv_builder` | CV Builder | منشئ السيرة الذاتية |
| `about.tool_guides_heading` | `nav.guides` | Guides | الأدلة |
| `about.tool_workspace_heading` | `term.workspace` | Workspace | مساحة العمل |
| `account.password_heading` | `form.password` | Password | كلمة المرور |
| `auth.forgot_heading` | `form.forgot_password` | Forgot your password? | نسيت كلمة المرور؟ |
| `billing_history.heading` | `nav.invoices` | Invoices | الفواتير |
| `checklist.heading` | `common.get_started` | Get started | ابدأ الآن |
| `checklist.step_cv` | `onboarding.cv_heading` | Build your CV | أنشئ سيرتك الذاتية |
| `checkout.payment_heading` | `term.payment` | Payment | الدفع |
| `checkout.test_mode_heading` | `term.test_mode` | Test mode | وضع الاختبار |
| `export.heading` | `term.download` | Download | تنزيل |
| `guide_article.on_this_page` | `guides.page_contents_heading` | On this page | في هذه الصفحة |
| `guides.index_heading` | `nav.guides` | Guides | الأدلة |
| `invoice.title` | `term.invoice` | Invoice | فاتورة |
| `landing.feature_cv_heading` | `nav.cv_builder` | CV Builder | منشئ السيرة الذاتية |
| `nav.footer_support_heading` | `nav.support` | Support | الدعم |
| `print.heading` | `cv_preview.print_button` | Print | طباعة |
| `settings.account_heading` | `common.account` | Account | الحساب |
| `settings.language_heading` | `common.language` | Language | اللغة |
| `settings.title` | `common.settings` | Settings | الإعدادات |
| `shortcuts.open_button` | `shortcuts.heading` | Keyboard shortcuts | اختصارات لوحة المفاتيح |
| `support.form_heading` | `nav.footer_contact` | Contact us | اتصل بنا |
| `support.heading` | `nav.support` | Support | الدعم |

## D. Channel (toast/message/status) — keep separate (4 keys)

Same sentence delivered through different channels, split deliberately in the master index. Example: `status.upload_complete` → `toast.upload_complete` ("Upload complete." / اكتمل الرفع.); `billing.limit_reached_title` → `toast.limit_reached`. Toast, status and message copy may diverge in length or punctuation per channel, so keep channel keys.

| Alias | Canonical | EN | AR |
| --- | --- | --- | --- |
| `billing.limit_reached_title` | `toast.limit_reached` | You've reached your document limit. | لقد وصلت إلى حد المستندات. |
| `message.loading_almost_done` | `converter.state_almost_done` | Almost done… | أوشك على الانتهاء… |
| `status.upload_complete` | `toast.upload_complete` | Upload complete. | اكتمل الرفع. |
| `unsaved.saved` | `toast.changes_saved` | Changes saved. | تم حفظ التغييرات. |

## E. SEO/social title — keep separate (1 keys)

`social.title` → `seo.home_title`, both the locked name DOCNYX — Documents Intelligence (Documents OS). Browser-tab title and social-share title are different surfaces that happen to match today; keep both keys so either can change without the other.

| Alias | Canonical | EN | AR |
| --- | --- | --- | --- |
| `social.title` | `seo.home_title` | DOCNYX — Documents Intelligence (Documents OS) | DOCNYX — ذكاء المستندات (نظام تشغيل المستندات) |

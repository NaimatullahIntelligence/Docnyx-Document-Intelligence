# Placeholder decision checklist — DOCNYX — Documents Intelligence (Documents OS)

Checklist only; no decision made here. Decisions are Jan's. Nothing published. Film paused. Exact name lock without full stop; approved copy locks preserved; no new claim.

## Placeholder keys: 267, grouped by decision

### A. Plan names, prices, limits and benefits — 36 keys

- Decision needed: Plan names, prices/currency, document limits, plan benefits/feature rows, billing periods, plan-change/cancel policy, and whether a pricing surface exists at all (currently held).
- Placeholders: {benefits}, {billing_period}, {date}, {feature_1}, {feature_2}, {feature_3}, {limit_note}, {limit}, {plan}, {price}, {retention_note}, {upgrade_note}, {used}
- When decided: {plan}, {price}, {limit}, {used}, {benefits}, {feature_1..3}, {billing_period}, {upgrade_note}, {limit_note} fill with the decided values; pricing FAQ answers and the 18 held pricing keys can then be released or rewritten.
- Keys: `billing.usage_count`, `billing.upgrade_to_plan`, `billing.price_per_month`, `billing.price_per_year`, `billing.upgrade_prompt`, `billing.upgrade_benefits`, `billing.limit_reached_body`, `billing.payment_success`, `faq.limit_reached_question`, `faq.limit_reached_answer`, `seo.pricing_title`, `seo.pricing_description`, `toast.limit_near`, `settings.current_plan`, `pricing.plan_name`, `pricing.plan_price_monthly`, `pricing.plan_price_yearly`, `pricing.plan_limit`, `pricing.choose_plan_button`, `pricing.comparison_feature_1`, `pricing.comparison_feature_2`, `pricing.comparison_feature_3`, `pricing.faq_change_plan_question`, `pricing.faq_cancel_question`, `dashboard.usage_summary`, `dashboard.usage_aria`, `dashboard.limit_near_body`, `dashboard.limit_reached_body`, `billing_history.plan_summary`, `checkout.summary_plan`, `checkout.summary_price`, `checkout.summary_total_today`, `checkout.success_body`, `duplicate.limit_note`, `invoice_detail.plan_value`, `invoice_detail.billing_period_value`

### B. Payment provider and payment method — 3 keys

- Decision needed: Payment provider choice and how saved payment methods are shown; billing stays in test mode until decided.
- Placeholders: {expiry}, {last4}, {payment_method}, {payment_note}
- When decided: {payment_method}, {last4}, {expiry}, {payment_note} fill with provider/method details; test-mode wording is then reviewed, not before.
- Keys: `billing_history.payment_method_summary`, `billing_history.payment_method_expiry`, `checkout.payment_body`

### C. Privacy, storage, retention, sharing and legal links — 6 keys

- Decision needed: Storage, retention/deletion, sharing policy, unsaved-work and undo-window behaviour, and the actual terms/privacy pages to link to. Approved lock: no privacy claim without this confirmation.
- Placeholders: {policy_note}, {privacy_link}, {terms_link}, {undo_note}, {unsaved_note}
- When decided: {retention_note}, {policy_note}, {unsaved_note}, {undo_note} become approved policy sentences; {terms_link}/{privacy_link} point to the real pages.
- Keys: `pricing.faq_change_plan_answer`, `pricing.faq_cancel_answer`, `auth.create_terms_line`, `checkout.terms_line`, `session.unsaved_note`, `undo.expired_line`

### D. Support and operations — 10 keys

- Decision needed: Support email, response-time commitment (if any), help route, and maintenance-window practice.
- Placeholders: {email}, {maintenance_window}, {response_time_note}, {support_email}
- When decided: {support_email}, {response_time_note}, {maintenance_window} fill; maintenance title/heading can go final.
- Keys: `faq.get_help_question`, `faq.get_help_answer`, `system.server_error_body`, `system.maintenance_title`, `system.maintenance_heading`, `system.maintenance_body`, `support.form_intro`, `support.success_body`, `support.error_body`, `support.email_line`

### E. Auth and account policy — 3 keys

- Decision needed: Password minimum length, verification/reset link expiry, and link destinations.
- Placeholders: {email}, {expiry_time}, {min_length}
- When decided: {min_length} and {expiry_time} fill with policy values; {verification_link}/{reset_link} are generated per user at send time.
- Keys: `validation.password_min_length`, `auth.verify_sent_body`, `auth.verify_expired_body`

### F. Upload limits and supported formats — 7 keys

- Decision needed: Maximum file size and the supported-format list beyond the confirmed PDF-to-DOCX flow; also the FAQ answer on formats.
- Placeholders: {max_size}, {supported_formats}
- When decided: {max_size} and {supported_formats} fill everywhere consistently; FAQ answer can be written.
- Keys: `message.error_file_too_large`, `faq.file_formats_question`, `faq.file_formats_answer`, `workspace.dropzone_formats`, `converter.dropzone_formats`, `converter.error_too_large_body`, `converter.error_unsupported_body`

### G. Product options (shortcuts, theme, region, accessibility, print/export) — 26 keys

- Decision needed: Actual keyboard shortcuts, theme/appearance options, region and date/time formats, accessibility options, paper sizes and export formats.
- Placeholders: {accessibility_note}, {action}, {contrast}, {date_format}, {format}, {language}, {motion}, {name}, {paper_size}, {region_note}, {region}, {shortcut}, {size}, {text_size}, {theme_note}, {theme}, {time_format}
- When decided: Option placeholders fill with the real option sets; settings copy can go final.
- Keys: `aria.language_switcher`, `nav.aria_language_switcher`, `cv_preview.download_button`, `print.paper_size_option`, `shortcuts.shortcut_value`, `shortcuts.aria_shortcut_for`, `export.download_as_button`, `export.export_as_button`, `export.format_with_size`, `export.preparing_format`, `export.aria_download_as`, `appearance.theme_note`, `appearance.aria_theme_option`, `language_region.intro`, `language_region.region_value`, `language_region.date_format_value`, `language_region.time_format_value`, `language_region.aria_language`, `language_region.aria_region`, `accessibility.intro`, `accessibility.text_size_value`, `accessibility.motion_value`, `accessibility.contrast_value`, `accessibility.aria_text_size`, `accessibility.aria_motion`, `accessibility.aria_contrast`

### H. Email sending setup (sender, links, receipt details) — 20 keys

- Decision needed: Sender identity/domain, button link destinations, and receipt email details. Copy itself is written; status is placeholder until sending is set up.
- Placeholders: {date}, {expiry_time}, {invoice_number}, {plan}, {price}, {reset_link}, {support_email}, {verification_link}
- When decided: No copy change expected; keys move to final once sending/links are confirmed, with {invoice_number} filled per receipt.
- Keys: `email.welcome_subject`, `email.welcome_heading`, `email.welcome_body`, `email.welcome_button`, `email.welcome_footer`, `email.verify_subject`, `email.verify_heading`, `email.verify_body`, `email.verify_button`, `email.verify_footer`, `email.reset_subject`, `email.reset_heading`, `email.reset_body`, `email.reset_button`, `email.reset_footer`, `email.receipt_subject`, `email.receipt_heading`, `email.receipt_body`, `email.receipt_button`, `email.receipt_footer`

### I. Runtime values (no decision needed; filled by the app) — 156 keys

- Decision needed: No decision. These are per-user/per-document values the app inserts: names, counts, dates, filenames, page numbers, search queries, invoice numbers, progress, and similar.
- Placeholders: {amount}, {billed_to}, {count}, {cv_name}, {date}, {description}, {dialog_title}, {document_name}, {done}, {extension}, {failed}, {field}, {filename}, {from}, {invoice_number}, {minutes}, {name}, {page_range}, {page_title}, {page}, {percent}, {position}, {query}, {reading_time}, {remaining}, {retry_time}, {size}, {source}, {state}, {step}, {suggestion}, {time_remaining}, {time}, {title}, {total_pages}, {total}, {to}, {type}, {updated_date}, {year}
- When decided: Nothing to fill by hand; Chaandni wires the variables. Listed so the 267 count reconciles.
- Keys: `billing.renewal_date`, `aria.remove_file`, `aria.document_actions`, `aria.open_document`, `aria.rename_document`, `aria.download_document`, `aria.delete_document`, `validation.required`, `status.file_selected`, `status.document_renamed`, `status.results_found`, `toast.document_ready`, `toast.processing`, `toast.limit_resets`, `count.documents_few`, `count.documents_many`, `count.documents_other`, `guides.card_reading_time`, `guides.card_updated`, `workspace.meta_created`, `workspace.meta_updated`, `workspace.meta_size`, `workspace.meta_type`, `workspace.delete_dialog_body`, `auth.error_too_many_attempts`, `converter.selected_file`, `converter.state_progress`, `converter.aria_progress`, `converter.success_body`, `dashboard.welcome_heading`, `dashboard.usage_remaining`, `billing_history.aria_download_invoice`, `billing_history.plan_renewal`, `checkout.summary_renewal`, `nav.footer_copyright`, `search.results_heading`, `search.results_count`, `search.aria_results_count`, `search.no_results_heading`, `search.guides_no_results`, `search.workspace_no_results`, `search.did_you_mean`, `document_detail.meta_name`, `document_detail.meta_type`, `document_detail.meta_size`, `document_detail.meta_created`, `document_detail.meta_updated`, `document_detail.meta_source`, `document_detail.aria_preview`, `document_detail.rename_success`, `document_detail.delete_body`, `cv_preview.rename_success`, `cv_preview.format_label`, `cv_preview.last_updated`, `pagination.page_status`, `pagination.page_number`, `pagination.aria_go_to_page`, `pagination.aria_current_page`, `pagination.all_shown`, `pagination.showing_range`, `pagination.per_page_option`, `pagination.aria_page_changed`, `pagination.aria_more_loaded`, `upload_queue.heading_count`, `upload_queue.summary`, `upload_queue.summary_failed`, `upload_queue.aria_summary`, `upload_queue.file_progress`, `upload_queue.aria_file_state`, `upload_queue.aria_remove_file`, `upload_queue.aria_retry_file`, `session.warning_body`, `session.aria_warning`, `relative_time.minutes_ago_few`, `relative_time.minutes_ago_many`, `relative_time.hours_ago_few`, `relative_time.hours_ago_many`, `relative_time.days_ago_few`, `relative_time.days_ago_many`, `relative_time.weeks_ago_few`, `relative_time.weeks_ago_many`, `relative_time.months_ago_few`, `relative_time.months_ago_many`, `relative_time.on_date`, `relative_time.aria_exact_time`, `bulk.selected_count`, `bulk.delete_heading`, `bulk.delete_confirm_button`, `bulk.download_done`, `bulk.delete_done`, `bulk.partial_failed`, `bulk.aria_selected`, `bulk.aria_select_document`, `bulk.aria_deselect_document`, `access.page_loaded`, `access.page_changed`, `access.dialog_opened`, `access.dialog_closed_named`, `access.results_updated`, `print.page_range_placeholder`, `print.aria_print_document`, `duplicate.heading`, `duplicate.name_value`, `duplicate.name_value_numbered`, `duplicate.success`, `duplicate.aria_document`, `duplicate.aria_cv`, `undo.deleted_message`, `undo.archived_message`, `undo.moved_message`, `undo.renamed_message`, `undo.undone_message`, `undo.aria_undo_delete`, `undo.aria_undo_archive`, `undo.aria_undo_move`, `dragdrop.files_count`, `dragdrop.aria_picked_up`, `dragdrop.aria_moved`, `dragdrop.aria_dropped`, `dragdrop.aria_drop_cancelled`, `dragdrop.aria_drag_handle`, `invoice_detail.heading`, `invoice_detail.number_value`, `invoice_detail.date_value`, `invoice_detail.amount_value`, `invoice_detail.total_value`, `invoice_detail.billed_to_value`, `invoice_detail.description_value`, `invoice_detail.aria_download`, `invoice_detail.aria_print`, `guide_article.reading_time_line`, `guide_article.updated_line`, `guide_article.previous_title`, `guide_article.next_title`, `guide_article.aria_previous`, `guide_article.aria_next`, `checklist.progress`, `checklist.aria_completed`, `checklist.aria_not_completed`, `export.file_size_line`, `filetype.aria_pdf`, `filetype.aria_docx`, `filetype.aria_cv`, `filetype.aria_guide`, `filetype.aria_unknown`, `filetype.pages_few`, `filetype.pages_many`, `filetype.extension_value`, `recent.opened_line`, `recent.edited_line`, `recent.converted_line`, `recent.downloaded_line`, `recent.aria_open`, `aria_labels.breadcrumb_current`, `aria_labels.pagination_page`, `aria_labels.pagination_go_to_page`

## OCR (separate, draft)

- `faq.ocr_question` and `faq.ocr_answer` are draft, conditional wording ("Where OCR is available…"). Decision needed: is OCR live? If yes, wording can be made definite and moved to final; if no, they stay draft/out. `term.ocr` is already final as a glossary term.

## Draft feature skeletons: 1340 keys, grouped by decision

### Marketing/content/support surfaces and their real content — 626 draft keys

- Waits on: Page/detail skeletons only (headings, empty/loading states, placeholders). Each waits on deciding the surface exists and supplying real content: names, dates, articles, jobs, partners, events, testimonials, help content, support-ticket behaviour, beta/waitlist/status/changelog practice.
- Sections: affiliate_detail_page (9), affiliates (11), award_detail_page (9), awards_page (9), banner (11), beta (12), beta_detail_page (9), blog (11), blog_detail_page (9), careers (11), case_studies_page (9), case_study_detail_page (9), changelog (11), changelog_detail_page (9), community (12), community_detail_page (9), comparison_page (9), customer_detail_page (9), customers_page (9), developer (10), developer_detail_page (9), diversity_page (9), enterprise (10), enterprise_detail_page (9), event_detail_page (9), events (11), glossary_page (9), guide_detail_page (9), help_article_detail_page (9), help_center (10), help_center_detail_page (9), integration_detail_page (9), integrations_directory_page (9), investors_page (9), job_detail_page (9), locations_page (9), marketplace (11), marketplace_detail_page (9), migration_page (9), newsletter (12), newsletter_detail_page (9), nps_detail_page (9), onboarding_tour_detail_page (9), partner_detail_page (9), partners (10), press (10), press_detail_page (9), rating (11), reviews (11), roadmap_page (9), sitemap_page (9), status_detail_page (9), status_page (12), support_tickets (14), survey (13), survey_detail_page (9), sustainability_page (9), team_page (9), template_detail_page (9), testimonial_detail_page (9), tour (12), waitlist (12), waitlist_detail_page (9), webinar_detail_page (9)

### Privacy, legal, security and account policy — 300 draft keys

- Waits on: Consent/cookie categories, privacy/terms/security page content, two-factor, sessions/devices, sign-in methods, audit log, API keys, webhooks, data export, backup, sharing permissions, delete-account. No policy content invented; each waits on its policy/feature decision.
- Sections: acceptable_use_page (9), accessibility_statement_page (9), account (7), api_keys (16), audit_log (14), auth (2), backup (16), consent (20), cookie_detail_page (9), cookie_page (9), copyright_page (9), data_export (14), licenses_page (9), nav (3), privacy_detail_page (9), privacy_page (9), security_detail_page (9), security_page (9), session (2), sessions_devices (14), settings (4), share (18), sharing_permissions (16), signin_methods (14), terms_detail_page (9), terms_page (9), two_factor (17), webhooks (15)

### Workspace/collaboration feature existence and behaviour — 277 draft keys

- Waits on: Folders, tags, favorites, comments, members/roles, notifications, activity log, templates, version history, archive/trash, import, integrations, storage/usage alerts. Each skeleton waits on the feature being confirmed and its behaviour (limits, retention, permissions) decided.
- Sections: activity_log (16), archive (25), billing_history (3), comments (18), favorites (16), folders (18), import (16), integrations (16), members (16), notification_preferences (17), notifications_center (16), referrals (14), roles (13), storage (16), tags (16), templates (13), usage_alerts (12), versions (16)

### Billing/commerce policy and offers — 120 draft keys

- Waits on: Plan-change/cancel/refund policy, coupons, credits, tax and billing-address requirements, receipt detail. All keep test-mode wording until billing decisions land.
- Sections: billing_address (16), coupons (14), credits (14), plan_change (24), pricing (1), receipt_detail (17), refund_detail_page (10), refund_page (10), tax_details (14)

### Feature existence: command palette and photo editor (hardcoded aria-labels audit) — 15 draft keys

- Waits on: 15 aria-label keys wait on confirming these surfaces exist in the repo as labelled.
- Sections: aria_labels (15)

### OCR live status — 2 draft keys

- Waits on: 2 FAQ keys wait on OCR being live; see above.
- Sections: faq (2)

## Reconciliation

- Placeholder: 267 keys in 9 decision groups above
- Draft: 1340 keys in 6 decision groups above
- Final merge set (v2): 879 keys; pricing hold: 18 keys
- Master index total: 2504 keys

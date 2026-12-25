# DOCNYX — Documents Intelligence (Documents OS)
## Release-day unification register

Every Lead-decided wording unification that applies at release, in one register. Register only: no string was changed in making it, no new claim is made, and every test-mode line stays exactly as written. Each row applies only when its key releases, recorded old/new in that release's changelog, followed by QA sections A, B, and H.

## A. Placeholder keys — 3 unifications

| Key | Current Arabic | Release Arabic | Applies with | Decision source |
|---|---|---|---|---|
| `email.verify_body` | يرجى تأكيد هذا البريد الإلكتروني لإكمال إعداد حسابك في DOCNYX. تنتهي صلاحية هذا الرابط خلال {expiry_time}: {verification_link} | أكّد هذا البريد الإلكتروني لإكمال إعداد حسابك في DOCNYX. تنتهي صلاحية هذا الرابط خلال {expiry_time}: {verification_link} | Wave 1 expiry + Wave 2 sender/link release of the verify email | Lead decision on email readiness review: unify at release with changelog |
| `email.verify_button` | تحقق من البريد | تأكيد البريد الإلكتروني | Same verify-email release as above | Lead decision on email readiness review: settled تأكيد variant at release |
| `system.server_error_body` | نعتذر عن ذلك. يرجى المحاولة مرة أخرى بعد قليل. وإذا استمرت المشكلة، تواصل معنا على {support_email}. | نعتذر عن ذلك. حاول مرة أخرى بعد قليل. وإذا استمرت المشكلة، تواصل معنا على {support_email}. | Wave 2 support-email release (the key releases when the support address is decided) | Lead decision on placeholder tone audit: direct-imperative unify at release |

English is unchanged in all three rows. The FAQ حد الاستخدام question (`faq.limit_reached_question`) is deliberately **not** in this register: Lead decided it stays as written.

## B. Draft keys — 56 topic_label unifications

One mechanical replacement repeated 56 times, from the v8 Topic/Subject split (Topic التصنيف, Subject الموضوع). Each row applies only if its surface is marked **ships**, in the same release as that surface, recorded once in that release's changelog. A surface marked never retires its key with the skeleton and needs no change. English "Topic" is unchanged in every row. The one draft Subject key, `support_tickets.subject_label` (الموضوع), is already correct and is not in this register.

| Key | Current Arabic | Release Arabic |
|---|---|---|
| `acceptable_use_page.topic_label` | الموضوع | التصنيف |
| `accessibility_statement_page.topic_label` | الموضوع | التصنيف |
| `affiliate_detail_page.topic_label` | الموضوع | التصنيف |
| `award_detail_page.topic_label` | الموضوع | التصنيف |
| `awards_page.topic_label` | الموضوع | التصنيف |
| `beta_detail_page.topic_label` | الموضوع | التصنيف |
| `blog_detail_page.topic_label` | الموضوع | التصنيف |
| `case_studies_page.topic_label` | الموضوع | التصنيف |
| `case_study_detail_page.topic_label` | الموضوع | التصنيف |
| `changelog_detail_page.topic_label` | الموضوع | التصنيف |
| `community_detail_page.topic_label` | الموضوع | التصنيف |
| `comparison_page.topic_label` | الموضوع | التصنيف |
| `cookie_detail_page.topic_label` | الموضوع | التصنيف |
| `cookie_page.topic_label` | الموضوع | التصنيف |
| `copyright_page.topic_label` | الموضوع | التصنيف |
| `customer_detail_page.topic_label` | الموضوع | التصنيف |
| `customers_page.topic_label` | الموضوع | التصنيف |
| `developer_detail_page.topic_label` | الموضوع | التصنيف |
| `diversity_page.topic_label` | الموضوع | التصنيف |
| `enterprise_detail_page.topic_label` | الموضوع | التصنيف |
| `event_detail_page.topic_label` | الموضوع | التصنيف |
| `glossary_page.topic_label` | الموضوع | التصنيف |
| `guide_detail_page.topic_label` | الموضوع | التصنيف |
| `help_article_detail_page.topic_label` | الموضوع | التصنيف |
| `help_center_detail_page.topic_label` | الموضوع | التصنيف |
| `integration_detail_page.topic_label` | الموضوع | التصنيف |
| `integrations_directory_page.topic_label` | الموضوع | التصنيف |
| `investors_page.topic_label` | الموضوع | التصنيف |
| `job_detail_page.topic_label` | الموضوع | التصنيف |
| `licenses_page.topic_label` | الموضوع | التصنيف |
| `locations_page.topic_label` | الموضوع | التصنيف |
| `marketplace_detail_page.topic_label` | الموضوع | التصنيف |
| `migration_page.topic_label` | الموضوع | التصنيف |
| `newsletter_detail_page.topic_label` | الموضوع | التصنيف |
| `nps_detail_page.topic_label` | الموضوع | التصنيف |
| `onboarding_tour_detail_page.topic_label` | الموضوع | التصنيف |
| `partner_detail_page.topic_label` | الموضوع | التصنيف |
| `press_detail_page.topic_label` | الموضوع | التصنيف |
| `privacy_detail_page.topic_label` | الموضوع | التصنيف |
| `privacy_page.topic_label` | الموضوع | التصنيف |
| `refund_detail_page.topic_label` | الموضوع | التصنيف |
| `refund_page.topic_label` | الموضوع | التصنيف |
| `roadmap_page.topic_label` | الموضوع | التصنيف |
| `security_detail_page.topic_label` | الموضوع | التصنيف |
| `security_page.topic_label` | الموضوع | التصنيف |
| `sitemap_page.topic_label` | الموضوع | التصنيف |
| `status_detail_page.topic_label` | الموضوع | التصنيف |
| `survey_detail_page.topic_label` | الموضوع | التصنيف |
| `sustainability_page.topic_label` | الموضوع | التصنيف |
| `team_page.topic_label` | الموضوع | التصنيف |
| `template_detail_page.topic_label` | الموضوع | التصنيف |
| `terms_detail_page.topic_label` | الموضوع | التصنيف |
| `terms_page.topic_label` | الموضوع | التصنيف |
| `testimonial_detail_page.topic_label` | الموضوع | التصنيف |
| `waitlist_detail_page.topic_label` | الموضوع | التصنيف |
| `webinar_detail_page.topic_label` | الموضوع | التصنيف |

Decision source: Lead decision on draft tone audit — unify on ships-marked surfaces at release with changelog; no change now.

## C. Already applied, for completeness

These Lead-decided unifications are done and are **not** release-day items: dashboard لوحة التحكم (flags resolution), 9 terminology unifications (v3), 7 aria label-in-name fixes (v4), 2 sentence-case headings (v5), 11 direct-imperative keys removing يرجى from the merge set (v6), 1 plain-language fix (v7), Topic/Subject, Check/Verify, and حد المستندات splits (v8), draft pagination الذهاب form and neutral تم تحديد {command} selected announcement (draft, applied in master index). `guide_article.toc_aria` stays unchanged by Lead decision.

## How to use this register at release

1. When a wave or surface releases, check its keys against sections A and B.
2. Apply the release form in the same release as the key itself, never earlier and never separately.
3. Record old/new for every applied row in that release's changelog.
4. Re-run QA sections A, B, and H; refresh bundle counts in the same release.
5. Strike applied rows from this register in the same release, so it always shows only what is still owed.

Counts unchanged: merge v8 879, pricing hold 18, placeholder 267, draft 1340. Nothing published; film paused.

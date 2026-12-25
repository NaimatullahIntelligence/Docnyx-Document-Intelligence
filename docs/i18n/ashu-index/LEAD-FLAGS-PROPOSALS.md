# Open Lead flags — decision-ready proposals (draft) — DOCNYX — Documents Intelligence (Documents OS)

Proposals for the 5 flags left open by earlier audits. Draft report only; no change applied. Each flag has a clear recommendation so Lead can decide in one pass. Nothing published. Film paused. Exact name lock without full stop; approved copy locks preserved; no new claim.

## 1. Support form: Topic and Subject both الموضوع

- Keys: `support.topic_label` "Topic" / الموضوع; `support.label_subject` "Subject" / الموضوع.
- Problem: if both fields appear on the support form together, Arabic users see two identical labels for two different fields.
- **Recommendation: apply.** `support.topic_label` Arabic الموضوع → التصنيف ("category"). Subject keeps الموضوع, which is the natural Arabic for an email-style subject.
- Why: one key, no English change, labels become distinguishable. If only one field ships, التصنيف is still correct for a topic picker, so there is no downside either way.
- Alternative: keep both الموضوع and rely on the fields never appearing together. Not recommended; that is a layout assumption copy should not depend on.

## 2. Check your email / Verify your email share one Arabic sentence

- Keys: `auth.verify_sent_heading` "Check your email" / تحقق من بريدك الإلكتروني; `account.verify_email_link` "Verify your email" / تحقق من بريدك الإلكتروني.
- Problem: English distinguishes looking at the inbox (check) from confirming the address (verify); Arabic currently says the same for both. The heading is a prompt after signup; the link is an action in account settings.
- **Recommendation: apply.** `account.verify_email_link` Arabic تحقق من بريدك الإلكتروني → تأكيد بريدك الإلكتروني ("confirm your email address"), matching the action meaning. Heading keeps تحقق من بريدك الإلكتروني.
- Why: one key, both sentences stay natural, and screen-reader/link lists no longer show the account action with the same name as the signup heading.
- Alternative: keep one Arabic sentence for both. Acceptable, since context differs, but the distinction is free to make.

## 3. `term.limit` glossary scope: حد الاستخدام vs حد المستندات

- Key: `term.limit` "Limit" / حد الاستخدام ("usage limit"). Running copy everywhere says حد المستندات ("document limit"), e.g. "You've reached your document limit" / لقد وصلت إلى حد المستندات.
- Problem: the glossary term is broader than every current use. If plan copy is released later with other limits (storage, file size), the broad term helps; until then glossary and interface disagree.
- **Recommendation: apply now, revisit at pricing release.** `term.limit` Arabic حد الاستخدام → حد المستندات, matching all current interface copy. If pricing decisions introduce non-document limits, Lead can widen the glossary term then, with the new copy in hand.
- Why: consistency today beats a hypothetical broader scope; the change is one glossary key and touches no interface string.
- Alternative: keep حد الاستخدام and treat حد المستندات as the specific instance. Defensible, but then the glossary does not describe the product as shipped.

## 4. `guide_article.toc_aria` landmark: "Table of contents" vs visible "On this page"

- Keys: `guide_article.toc_aria` "Table of contents" / جدول المحتويات; visible heading `guides.page_contents_heading` "On this page" / في هذه الصفحة.
- Lead already decided this stays (aria audit). Included here only to close the flag formally.
- **Recommendation: keep, no change.** It labels a navigation landmark, not a control, so voice-control label-in-name risk is minimal, and "Table of contents" is the clearer landmark name for screen-reader landmark lists.
- Alternative: match the visible heading ("On this page" / في هذه الصفحة) if Lead prefers strict label matching everywhere. One key either way.

## 5. Draft Stage 5R pagination: الانتقال vs الذهاب

- Keys: `aria_labels.pagination_go_to_page` (draft) "Go to page {page}" / الانتقال إلى الصفحة {page}; `pagination.aria_go_to_page` (placeholder) "Go to page {page}" / الذهاب إلى الصفحة {page}.
- Problem: same English, two Arabic verbs, in two keys for the same control. Both are outside the merge set (draft/placeholder), so nothing user-facing is affected today.
- **Recommendation: apply in the draft now.** `aria_labels.pagination_go_to_page` Arabic الانتقال إلى الصفحة {page} → الذهاب إلى الصفحة {page}, so the draft is release-ready and matches the placeholder key and the v4 pagination wording (السابق، الصفحة السابقة).
- Why: zero merge-set impact; removes a known inconsistency before the draft is ever released.
- Alternative: leave it until the command-palette/photo-editor surfaces are confirmed. Also fine; the flag simply stays open longer.

## Summary for Lead

| # | Flag | Recommendation | Keys touched | Set |
| --- | --- | --- | --- | --- |
| 1 | Topic/Subject الموضوع | Apply: Topic → التصنيف | 1 | Merge set v7 |
| 2 | Check/Verify email | Apply: Verify link → تأكيد بريدك الإلكتروني | 1 | Merge set v7 |
| 3 | `term.limit` scope | Apply: → حد المستندات, revisit at pricing | 1 | Merge set v7 |
| 4 | `toc_aria` landmark | Keep as decided | 0 | Merge set v7 |
| 5 | Pagination الانتقال/الذهاب | Apply in draft: → الذهاب | 1 | Draft |

If Lead approves 1–3, they land as one small version (v8, 3 keys changed, 879 keys, pricing hold still out). Flag 5 can ride along in the master index without touching the merge set. No change applied yet; this report is draft.

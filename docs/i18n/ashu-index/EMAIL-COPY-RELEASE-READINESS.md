# Email copy release-readiness review — DOCNYX — Documents Intelligence (Documents OS)

The 20 `email.*` keys checked against their release conditions. No new
copy or claim, no email address or link decided here, and the test-mode
line stays exactly as written. All 20 keys are placeholder status today;
none is in merge set v8.

## What is ready now

The wording itself is complete in both languages for all four emails,
with placeholder sets identical between EN and AR:

- Welcome (5 keys): subject, heading, body, button, footer. Body names
  only confirmed features: PDF to DOCX, CV Builder, workspace, Arabic
  and English.
- Verify email (5 keys): subject, heading, body, button, footer. Footer
  is security-safe: ignore-if-not-you, reveals nothing about accounts.
- Password reset (5 keys): subject, heading, body, button, footer.
  Footer states the password will not change if ignored.
- Test-mode receipt (5 keys): subject, heading, body, button, footer.
  Body carries the test-mode line in both languages: no real charge was
  made.

No string contains a real address, link, code, price, or plan name; every
variable is a placeholder.

## What is held, and by which decision

| Keys | Held by | Release condition |
| --- | --- | --- |
| All 20 `email.*` | Wave 2 sender identity | From name/address/domain and reply-to decided, SPF/DKIM in place so verify/reset mail does not land in spam |
| `email.verify_body`, `email.reset_body` (`{expiry_time}`, links) | Wave 1 link expiry + Wave 2 link destinations | Decided expiry value, same in email and in-app strings; real link destinations only when the link lock lifts |
| `email.welcome_footer`, `email.receipt_footer` (`{support_email}`) | Wave 2 support email | Address decided and actually monitored before it appears in sent mail |
| `email.receipt_*` (5 keys, `{plan}`, `{price}`) | Wave 5 pricing gate | Plan and price decided; test-mode line reviewed only with the separate leaving-test-mode decision |
| Button destinations (welcome, verify, reset, receipt) | Wave 2 link destinations | Buttons point at real pages only when the link lock lifts; no invented address |

Release order follows the impact tracker: welcome, verify, and reset
(15 keys) can release with Waves 1–2; receipt (5 keys) releases with
Wave 5. Placeholder count falls accordingly, 267 → 232 after Waves 1–2
email included, receipt held.

## Two wording checks for release day (Lead decision, not changed here)

1. `email.verify_body` Arabic still uses the older يرجى form. The Arabic
   tone audit unified the merge set to direct imperative in v6; this key
   was placeholder and outside that set. At release, unify it the same
   way under Lead approval so email tone matches the product.
2. `email.verify_button` Arabic reads تحقق من البريد, while the settled
   variant for the verify action is تأكيد (see glossary: Check تحقق vs
   Verify تأكيد, applied in v8). At release, confirm the button form with
   the Lead so email and in-app verify actions match.

Neither check blocks the decisions; both are one-line unifications at
release, recorded in that release's changelog.

## Release checks

- Expiry value identical in email body, in-app verify strings, and both
  languages; links single-use and expiring as the copy states.
- Sender identity matches the decided From name in both languages; test
  sends land in inbox, not spam, in Arabic and English.
- Support address monitored; receipt test-mode line present verbatim
  until the separate Wave 5 decision changes it everywhere at once.
- QA sections A, B, and H on the released keys; counts and bundle
  refreshed in the same release.

Counts unchanged by this review: merge v8 879, pricing hold 18,
placeholder 267, draft 1340. Nothing published. Film paused.

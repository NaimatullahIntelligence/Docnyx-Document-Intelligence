# Wave 5 pricing-gate brief — DOCNYX — Documents Intelligence (Documents OS)

Draft brief only. No plan name, price, limit, benefit, or payment provider
is chosen here. The approved locks stay exactly as they are: **no pricing
section or claim yet, and billing in test mode with no real charge.** This
brief lists the decisions that must be made before any of that changes.
Nothing is published.

Scope: Group A plans/prices/limits/benefits (36 placeholder keys) + Group B
payment provider/method (3 placeholder keys) + the 18 pricing-hold keys
held out of merge set v8. The receipt email keys (5, Wave 2 Q6) and the
plan-change/cancel policy keys (2, Wave 4 Q7) also release here, and only
here.

---

## Q1. Does a pricing surface exist at all?

- Decide: whether a pricing page/section ships, and whether pricing is
  linked from navigation and footer.
- Releases: the 18 pricing-hold keys (16 `pricing.*` plus `nav.pricing`
  and `landing.footer_pricing`) join the merge set, and
  `seo.pricing_title` / `seo.pricing_description` can be written for real.
- Common options: no pricing surface yet, access after approval as now;
  a pricing surface that shows plans while billing stays in test mode; a
  pricing surface only once live billing is separately approved (Q7).
- Note: the held keys contain no prices, names, or benefits, but merging
  them creates the surface. That is why they are held until this decision,
  not merged on the strength of the wording alone.

## Q2. Plans: how many, and what they are called

- Decide: the number of plans and each plan's name in English and Arabic,
  including whether there is a free plan and which plan, if any, is marked
  most popular.
- Releases `{plan}` and plan-name wording in: `pricing.plan_name`,
  `pricing.choose_plan_button`, `billing.upgrade_to_plan`,
  `settings.current_plan`, `billing_history.plan_summary`,
  `checkout.summary_plan`, `checkout.success_body`,
  `invoice_detail.plan_value`, and the plan reference in
  `faq.limit_reached_answer`.
- Note: plan names are claims about what each tier is. A name that implies
  a capability must match a benefit that actually ships (Q5), and Arabic
  names need the same care as English, not transliteration by default.

## Q3. Prices, currency, and billing periods

- Decide: each plan's price, the currency, whether monthly and yearly
  billing both exist, any yearly difference, and whether shown prices
  include tax.
- Releases: `pricing.plan_price_monthly`, `pricing.plan_price_yearly`,
  `billing.price_per_month`, `billing.price_per_year`,
  `checkout.summary_price`, `checkout.summary_total_today`,
  `billing_history.plan_summary`, `invoice_detail.billing_period_value`,
  and the `{price}` / `{billing_period}` values in receipt and invoice
  copy.
- Note: prices render through the currency formatter with bidi isolation
  inside Arabic, per the format guide. A price shown anywhere is a claim,
  so page, checkout, invoice, and receipt must all show the same decided
  value, and test-mode wording stays on every one of them until Q7.

## Q4. Limits: what each plan allows

- Decide: the document limit per plan, the period it runs over, when it
  resets, what counts toward it, and what happens when it is reached
  (together with the Wave 4 retention confirmation).
- Releases: `pricing.plan_limit`, `billing.usage_count`,
  `billing.limit_reached_body`, `dashboard.usage_summary`,
  `dashboard.usage_aria`, `dashboard.limit_near_body`,
  `dashboard.limit_reached_body`, `toast.limit_near`,
  `faq.limit_reached_question`, `faq.limit_reached_answer`,
  `duplicate.limit_note`, and the `{limit}` / `{used}` / `{limit_note}` /
  `{upgrade_note}` values.
- Note: `term.limit` currently reads حد المستندات (document limit) by Lead
  decision. If plans later limit something else as well, that term is
  revisited at this release, as recorded when it was set.

## Q5. Benefits and comparison rows

- Decide: what each plan actually includes, row by row, and what the
  upgrade prompt may honestly promise.
- Releases: `pricing.comparison_feature_1`, `pricing.comparison_feature_2`,
  `pricing.comparison_feature_3`, `billing.upgrade_prompt`,
  `billing.upgrade_benefits`, and the `{benefits}` / `{feature_1..3}`
  values. Further rows need new keys, written after the decision.
- Note: every row must be a shipped capability, checked in both languages.
  Earlier copy removed unconfirmed benefits such as faster processing and
  priority support; they stay out unless they become real and are decided
  here.

## Q6. Payment provider and saved method display

- Decide: the payment provider, which payment methods are accepted, and
  how a saved method is shown to the user.
- Releases: `checkout.payment_body` (`{payment_note}`),
  `billing_history.payment_method_summary` (`{payment_method}`, `{last4}`),
  and `billing_history.payment_method_expiry` (`{expiry}`).
- Note: only masked details are ever shown (last four digits and expiry),
  never a full number, in either language, with bidi isolation in Arabic.
  Provider naming in copy follows the decision; until then no provider is
  named anywhere.

## Q7. Leaving test mode, and plan-change/cancel/refund policy

- Decide, as a separate explicit decision: whether and when billing leaves
  test mode and real charges begin. Also decide upgrade, downgrade, and
  cancellation behaviour (effective date, grace period, what happens to
  documents and access, with Wave 4 Q7) and the refund position.
- Releases: `pricing.faq_change_plan_question`,
  `pricing.faq_cancel_question`, the two `{policy_note}` answers from
  Wave 4 Q7, `billing.payment_success`, and the receipt email keys from
  Wave 2 Q6. Test-mode lines across pricing, checkout, invoice, and
  receipt copy are reviewed and changed only under this decision, all
  together, never one surface at a time.
- Note: until this decision is made, every billing surface keeps saying
  test mode and no real charge, exactly as it does now. A pricing surface
  existing (Q1) does not by itself change that.

---

## What answering Wave 5 releases

- Q1–Q6 answered: Group A (36) and Group B (3) keys can be filled with the
  decided values and go final, the 18 pricing-hold keys join the merge
  set, and the receipt email (5) and policy answers (2) release with them.
  Test-mode wording stays unless Q7 is also decided.
- Placeholder total: 267 now; Waves 1–4 releasable keys would bring it to
  202, and Wave 5's 39 placeholder keys plus the 5 receipt and 2 policy
  keys counted in earlier waves would bring it to 156, which is exactly
  Group I runtime values: no decision left, only app-filled values. Draft
  (1340) still waits on its own feature decisions.
- Release checks when answers arrive: same names, prices, limits, and
  benefits in EN and AR and on every surface; currency and period
  formatting per the format guide with bidi isolation; comparison rows
  verified against shipped capability; test-mode lines untouched unless
  Q7 decided otherwise; then QA sections A, B, C, and H.

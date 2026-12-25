# Draft groups decision brief — DOCNYX — Documents Intelligence (Documents OS)

Draft brief only. No feature or surface is confirmed here. The 1340 draft
keys are skeletons: headings, empty and loading states, and placeholders,
written so copy exists if a feature ships. None of them is a promise that
the feature exists. This brief turns each group into the decision that
releases it. Nothing is published.

How to answer, per surface: **ships** (confirm it exists and supply its
real content or behaviour), **not now** (skeleton stays draft, nothing
shown to users), or **never** (skeleton can be retired from the index).
A surface marked ships still needs its real content or behaviour before
its keys go final; the skeleton alone never ships.

---

## Group 1. Marketing, content, and support surfaces — 626 keys

- Decide, surface by surface: which public pages and content surfaces
  exist (blog, guides detail, help center and articles, changelog, status,
  beta, waitlist, survey, reviews, newsletter, community, press, careers,
  partners, affiliates, marketplace, developer, events and webinars, tour,
  rating, enterprise, security/privacy/terms/refund/cookie and the other
  policy and company pages, plus their detail pages), and what real
  content each carries.
- Also decide support-ticket behaviour (14 keys): whether tickets exist
  alongside the support form and email from Wave 2, and what users are
  told about replies.
- Note: content surfaces need real content: article titles and dates, job
  roles, partner and customer names, testimonials, event details. None of
  that is invented in the skeletons, and none may be invented at release.
  A page with no real content stays draft or does not ship; an empty
  marketing page is worse than no page.

## Group 2. Privacy, legal, security, and account policy — 300 keys

- Decide: cookie consent categories and behaviour; privacy, terms,
  security, acceptable-use, copyright, accessibility-statement, and
  licenses page content; two-factor, sessions/devices, and sign-in
  methods; audit log; API keys and webhooks; data export; backup;
  sharing and sharing permissions; account deletion.
- Gate: this group sits behind the Wave 4 privacy gate. Storage,
  retention, and sharing facts must be confirmed before any of this copy
  is written for real, and no security or privacy claim ships ahead of
  the behaviour it describes.
- Note: API-key, webhook, session, and device copy carries placeholders
  only. Real keys, secrets, codes, and device details never enter copy,
  in either language, at any stage.

## Group 3. Workspace and collaboration features — 277 keys

- Decide, feature by feature: folders, tags, favorites, comments,
  members and roles, notifications center and preferences, activity log,
  templates, version history, archive and trash, import, integrations,
  storage and usage alerts, referrals.
- For each feature that ships, also decide its behaviour: limits,
  retention (with Wave 4), who can see and do what, and what happens at
  plan limits (with Wave 5).
- Note: collaboration copy is a permissions promise. Who can view, edit,
  share, or delete must be stated as it actually works, in both
  languages, before the feature is offered.

## Group 4. Billing and commerce policy and offers — 120 keys

- Decide: plan-change, downgrade, and cancellation behaviour; refund
  policy; coupons and promo codes; credits and gift cards; tax and
  billing-address requirements; receipt detail.
- Gate: this group sits behind the Wave 5 pricing gate. Plan names,
  prices, provider, and the test-mode position are decided there first;
  offers and policies are decided after, on top of real plans.
- Note: every key in this group keeps test-mode wording until leaving
  test mode is separately decided in Wave 5 Q7. A coupon or credit offer
  is a money promise and ships only when it can actually be redeemed.

## Group 5. Command palette and photo editor surfaces — 15 keys

- Decide: whether the command palette and photo editor surfaces found in
  the Stage 5R hardcoded aria-labels audit exist as labelled, and confirm
  the visible text each label belongs to.
- Ready when confirmed: `STAGE5R-DRAFT-ARIA-READINESS.md` already checked
  all 15 labels (command palette 6, photo editor 9), including
  label-in-name, group labels, and the live-region announcement; the
  neutral selected wording is applied in draft.
- Note: these are accessibility labels for real controls. They go final
  only attached to the controls they name, checked with a screen reader
  in both languages.

## Group 6. OCR live status — 2 keys, one fact

- Confirm one fact: **is OCR live in the product, or not?**
- If live: `faq.ocr_question` and `faq.ocr_answer` are rewritten from
  conditional draft wording ("Where OCR is available…") into definite
  final copy that says only what OCR actually does, with no accuracy or
  speed claim that has not been verified.
- If not live: the two keys stay draft and out of the product, and no
  other copy mentions OCR as an available capability. `term.ocr` stays
  final either way; it is only a glossary term.
- Note: this is a fact to confirm, not an option to choose. Copy follows
  the fact, never the other way round.

---

## What answering releases

- Each surface or feature marked ships, with its real content or
  behaviour supplied and verified, releases its skeleton keys to be
  written for real and go final, group by group. Surfaces marked not now
  stay draft at no cost; surfaces marked never can be retired so the
  index only carries live possibilities.
- Counts now: merge v8 879, pricing hold 18, placeholder 267, draft 1340
  (626 + 300 + 277 + 120 + 15 + 2). This brief changes none of them; it
  only frames the decisions.
- Release checks per group: real content or behaviour verified before
  copy goes final, same meaning in EN and AR, gates respected (Wave 4
  before Group 2 claims, Wave 5 before Group 4 offers), placeholders only
  where values are runtime, then QA sections A, B, and H.

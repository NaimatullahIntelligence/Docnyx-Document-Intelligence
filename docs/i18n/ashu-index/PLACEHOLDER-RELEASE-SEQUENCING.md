# Placeholder release sequencing plan (draft) — DOCNYX — Documents Intelligence (Documents OS)

Proposed order for releasing the 267 placeholder keys as decisions land, based on `DECISION-CHECKLIST.md` groups A–I. Draft proposal only; no decision made here — decisions are Jan's, release order is Lead/Chaandni's. Nothing published. Film paused. Exact name lock without full stop; approved copy locks preserved; no new claim.

Principle: release what needs no decision first, then small decisions that unblock core flows, then operations, then options, and keep pricing/privacy — the two locked claim areas — last and gated.

## Wave 0 — with the v8 merge: Group I, runtime values (156 keys)

- Decision needed: none. The app fills names, counts, dates, filenames, page numbers.
- Information needed: none beyond wiring; formatters per `FORMAT-GUIDE.md`, bidi isolation per `BIDI-AUDIT.md`.
- Release check: QA-CHECKLIST sections A, B, H — placeholder sets EN/AR identical, inserted values isolated, Arabic plural forms correct for 1 / 2 / 3–10 / 11+.

## Wave 1 — core-flow policies: Group E, auth/account (3 keys) + Group F, upload limits/formats (7 keys)

- Why first among decisions: sign-up and upload are the two flows every user touches; both groups are tiny and independent of pricing/privacy.
- E needs: password minimum length, verification/reset link expiry.
- F needs: maximum file size, supported-format list beyond the confirmed PDF-to-DOCX flow.
- Release check: auth and converter/workspace strings show the decided values in EN and AR; no other placeholder in those flows; error wording still non-blaming with real limits inserted.

## Wave 2 — operations: Group D, support/operations (10 keys) + Group H, email sending (20 keys)

- Why next: support and transactional email must be real before any wider access; neither touches pricing or privacy claims.
- D needs: support email address, response-time commitment (or explicit none), maintenance-window practice.
- H needs: sender identity, button/link destinations, receipt detail fields. Copy is written; this is sending setup, not new copy.
- Release check: support page/form complete in both languages; welcome/verify/reset/receipt emails render EN and AR with real links, expiry from Wave 1, test-mode wording intact on receipts.

## Wave 3 — product options: Group G (26 keys)

- Why here: shortcuts, theme, region/date-time, accessibility and print/export options improve the product but block nothing.
- Needs: actual keyboard shortcut combinations, theme options offered, region/date-time format choices, accessibility options offered, paper sizes and export formats.
- Release check: every `{shortcut}`/`{format}`/`{paper_size}` value matches the shipped option exactly; aria labels for options present EN/AR; length/wrap notes from `LENGTH-AUDIT.md` still hold.

## Wave 4 — privacy gate: Group C, privacy/storage/retention/sharing/legal (6 keys)

- Why gated: the approved lock says no privacy claim without storage/retention/sharing confirmation. This wave is the confirmation.
- Needs: where documents are stored, retention/deletion policy, sharing policy, unsaved-work/undo behaviour, terms/privacy page destinations.
- Release check: released wording says exactly the confirmed policy and nothing broader, EN and AR; only then may related draft privacy/legal skeletons (300 draft keys) be considered, each on its own decision.

## Wave 5 — pricing and payment together: Group A, plans/prices/limits/benefits (36 keys) + Group B, payment provider/method (3 keys) + 18 pricing-hold keys

- Why last and together: the approved lock says no pricing section or claim yet. Plan copy without a provider, or a provider without plans, releases nothing usable; together they release the whole billing surface at once. Billing stays in test mode until a separate decision changes that.
- A needs: plan names, prices and currency, document limits per plan, benefits/feature rows, billing periods, plan-change/cancel policy, and the decision to show a pricing surface at all.
- B needs: payment provider choice, saved payment-method display format.
- Release check: 36 + 3 placeholder keys and the 18 held pricing keys released as one reviewed set; prices through the currency formatter with bidi isolation; `term.limit` scope revisited if non-document limits appear; test-mode/no-real-charge wording present until live billing is separately approved.

## Any wave — OCR (2 draft FAQ keys, separate)

- Needs: one fact — is OCR live?
- If live: `faq.ocr_question`/`faq.ocr_answer` wording made definite and final. If not: stays draft/out. Independent of every wave above.

## Summary

| Wave | Groups | Keys | Gate |
| --- | --- | --- | --- |
| 0 | I runtime | 156 | None; wiring only |
| 1 | E auth + F upload | 3 + 7 | Two small policy decisions |
| 2 | D support + H email | 10 + 20 | Operations setup |
| 3 | G product options | 26 | Shipped-option confirmation |
| 4 | C privacy/retention/sharing | 6 | Storage/retention/sharing confirmation (lock) |
| 5 | A plans/prices + B provider + pricing hold | 36 + 3 + 18 | Pricing decision (lock); test mode until separately changed |
| Any | OCR FAQ (draft) | 2 | OCR live status |

Total placeholder keys sequenced: 156 + 10 + 30 + 26 + 6 + 39 = 267, plus the 18 pricing-hold keys in Wave 5. Each wave releases only its own keys, re-runs the relevant QA-CHECKLIST sections, and updates the bundle counts before the next wave starts.

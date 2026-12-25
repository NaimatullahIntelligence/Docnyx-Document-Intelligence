# Final summary — DOCNYX — Documents Intelligence (Documents OS)

For Chaandni. The whole Arabic/English copy bundle on one page. No new copy or claim; this only arranges the existing packs. Nothing published. Film paused.

Exact name lock: **DOCNYX — Documents Intelligence (Documents OS)**, without a full stop as part of the name. Approved copy locks: approved definition and Arabic name ذكاء المستندات (نظام تشغيل المستندات); full name on first/hero mention, then DOCNYX (short exception in small spaces); no pricing section or claim yet; no privacy claim without storage/retention/sharing confirmation; link later; access after approval, no timeline promise.

## Counts (master index: 2504 keys)

| Set | Keys | Status |
| --- | --- | --- |
| Merge set v8 (`en.v8.json` / `ar.v8.json`) | 879 | Merge into the repo dictionary now |
| Pricing hold (`PRICING-HOLD.md`) | 18 | Held until pricing is decided |
| Placeholder (`EXCLUSIONS.md`, `DECISION-CHECKLIST.md`) | 267 | Held; 156 need only runtime values, the rest wait on decisions |
| Draft (`EXCLUSIONS.md`, `DECISION-CHECKLIST.md`) | 1340 | Held; feature/content skeletons waiting on decisions |

879 + 18 + 267 + 1340 = 2504. Superseded merge files (v2–v7, final, revised) are listed in `README.md`; do not merge from them.

## How v7 was reached

Each step was audited, approved by Lead, applied as only the approved keys, and verified (879/879, identical EN/AR key sets, no placeholders, pricing out):

1. v2 — taglines applied, dashboard term unified to لوحة التحكم, 8 SEO/system titles corrected (`CHANGELOG-V2.md`).
2. v3 — 11 terminology unifications (`TERMINOLOGY-AUDIT.md`, `CHANGELOG-V3.md`); 3 flags stay flagged.
3. v4 — 7 aria-label fixes (`ARIA-AUDIT.md`, `CHANGELOG-V4.md`); `guide_article.toc_aria` stays.
4. v5 — 2 capitalisation fixes (`PUNCTUATION-AUDIT.md`, `CHANGELOG-V5.md`).
5. v6 — 11 Arabic tone keys, يرجى removed (`ARABIC-TONE-AUDIT.md`, `CHANGELOG-V6.md`).
6. v7 — 1 English tone key (`ENGLISH-TONE-AUDIT.md`, `CHANGELOG-V7.md`).
7. v8 — 3 Lead-flag keys (`LEAD-FLAGS-PROPOSALS.md`, `CHANGELOG-V8.md`); landmark kept, draft pagination fixed outside the merge set.

Also final: `LENGTH-AUDIT.md` (truncation risk low; wording stays, wrapping allowed) and `BIDI-AUDIT.md` (placeholder strings correct; isolate inserted values at runtime).

## Integration order

1. Merge `en.v8.json` and `ar.v8.json` (879 keys each). Where the repo already has a key with different wording, flag it; do not silently overwrite.
2. Confirm changed keys landed exactly per `CHANGELOG-V2.md` through `CHANGELOG-V8.md`.
3. Hold out the 18 pricing, 267 placeholder and 1340 draft keys.
4. Canonical mapping: Lead decision — Group A 130 safe aliases approved recommendation for Chaandni (`CANONICAL-DECISION-PROPOSALS.md`, `canonical-mapping.json`); Groups B–E 50 context keys stay separate; nothing deleted, merge set v8 stays 879.
5. When placeholder keys are released, wire runtime values per `FORMAT-GUIDE.md`, isolate each inserted value per `BIDI-AUDIT.md`, and let buttons/headings wrap per `LENGTH-AUDIT.md`.
6. Release held keys only as their decisions land, in `PLACEHOLDER-RELEASE-SEQUENCING.md` wave order: Wave 0 runtime 156 with the merge, Wave 1 auth+upload, Wave 2 support+email, Wave 3 options, Wave 4 privacy gate, Wave 5 pricing+provider+18 pricing-hold keys; OCR FAQ on its own live-status fact.

## Verification steps after merge

1. EN and AR each contain the 879 v8 keys, identical key sets; no excluded or pricing-hold key present from this bundle.
2. No merged string contains a `{placeholder}` token.
3. Name lock exact, no full stop as part of the name; Arabic name where the full Arabic name is used.
4. لوحة التحكم everywhere; لوحة المعلومات nowhere. يرجى nowhere in the merge set.
5. Taglines and the 8 SEO/system titles match the changelogs exactly, including the `|` separator.
6. No pricing claim and no privacy/retention claim beyond the approved locks; merged billing copy keeps test-mode, no-real-charge wording.
7. If canonical mapping was applied: only Group A 130 aliases applied, Groups B–E 50 separate; every alias resolves to its canonical key, no self-maps, no alias points outside the merged set.
8. Run `QA-CHECKLIST.md` sections A–J as the full post-merge pass; each check states its expected result.

Stage 5R note: `STAGE5R-DRAFT-ARIA-READINESS.md` covers the 15 draft command-palette/photo-editor aria labels and their release conditions; the neutral selected-announcement wording is applied in draft only, merge set v8 untouched.

Wave briefs note: `WAVE1-DECISION-BRIEF.md` (4 questions, releases 10 keys), `WAVE2-DECISION-BRIEF.md` (6 questions, Group D 10 + Group H 20, receipt 5 held for Wave 5), `WAVE3-DECISION-BRIEF.md` (5 questions, 26 Group G keys), `WAVE4-PRIVACY-GATE-BRIEF.md` (7 confirmation questions, Group C 6, no privacy claim written, gate closed until facts confirmed), and `WAVE5-PRICING-GATE-BRIEF.md` (7 questions, Group A 36 + Group B 3 + 18 pricing-hold, no name/price/provider chosen, billing stays test mode). No option is chosen in any brief; counts unchanged: merge v8 879, pricing hold 18, placeholder 267, draft 1340.

Draft briefs note: `DRAFT-GROUPS-DECISION-BRIEF.md` frames the 1340 draft keys in 6 groups (626/300/277/120/15/2) as ships / not now / never, no feature confirmed, OCR as one fact question; `DECISION-SUMMARY-FOR-JAN.md` puts all 33 open questions on one page, smallest first, gates last, keys released per question, no option chosen. Counts unchanged: merge v8 879, pricing hold 18, placeholder 267, draft 1340.

Style guide note: `COPY-STYLE-GUIDE.md` collects the decided copy rules on one page for Chaandni and every future pack (name lock, terminology, tone, punctuation, aria, length/wrap, bidi, format, status discipline), each with its audit or Lead source; no new copy or claim. Counts unchanged: merge v8 879, pricing hold 18, placeholder 267, draft 1340.

Wiring and naming note: `RUNTIME-PLACEHOLDER-WIRING-SPEC.md` gives Chaandni the formatter, bidi isolation, and Arabic plural rules for the 156 runtime keys with example-only rendered sentences; `KEY-NAMING-CONVENTION-GUIDE.md` records the naming pattern and duplicate rule so future packs do not create duplicates. No value decided, no key renamed, no new claim. Counts unchanged: merge v8 879, pricing hold 18, placeholder 267, draft 1340.

Journey and canonical note: `USER-JOURNEY-COPY-MAP.md` maps the seven journey steps with status and gap flags for Chaandni, and `CANONICAL-MAPPING-FINAL.md`/`.json` is the approved mapping for reconcile, Group A 130 aliases to canonical with zero wording change and Groups B-E 50 context keys kept separate. No feature confirmed, no new claim. Counts unchanged: merge v8 879, pricing hold 18, placeholder 267, draft 1340.

Decision tracker note: `DECISION-IMPACT-TRACKER.md` states, for each Wave 1-5, OCR, and draft-group decision, which keys open, which files update, how counts move, and the release check, so Chaandni can act the moment an answer arrives. No option chosen, no new claim. Counts unchanged: merge v8 879, pricing hold 18, placeholder 267, draft 1340.

Glossary note: `GLOSSARY-FINAL.md` collects the 22 term.* keys and settled variants EN/AR in one place for Chaandni, each with its source decision; role-based differences are marked as not to fix. No term changed, no new claim. Counts unchanged: merge v8 879, pricing hold 18, placeholder 267, draft 1340.

Email readiness note: `EMAIL-COPY-RELEASE-READINESS.md` records the 20 email.* keys as wording-ready and held by Wave 1 expiry, Wave 2 sender/links/support, and Wave 5 for receipt, test-mode line intact. Lead decision: the two release-day wording checks (verify_body direct-imperative form, verify_button settled variant) unify at release with a changelog; no change now. Counts unchanged: merge v8 879, pricing hold 18, placeholder 267, draft 1340.

Placeholder tone audit note: `PLACEHOLDER-TONE-AUDIT.md` checked all 267 placeholder keys. Three release-day unifications are recorded with proposed forms: `email.verify_body` and `system.server_error_body` to direct imperative, `email.verify_button` to the settled تأكيد variant. Lead decision: all three unify at release with a changelog; the FAQ حد الاستخدام question stays as written; no change now. Counts unchanged: merge v8 879, pricing hold 18, placeholder 267, draft 1340.

Draft tone audit note: `DRAFT-TONE-AUDIT.md` checked all 1340 draft keys: no يرجى, no dialect, no blaming tone. One release pattern is recorded: the 56 draft `topic_label` keys still say الموضوع and unify to التصنيف at release on surfaces marked ships, per the v8 Topic/Subject split, with a changelog. Lead decision recorded; no change now. Counts unchanged: merge v8 879, pricing hold 18, placeholder 267, draft 1340.

Unification register note: `RELEASE-DAY-UNIFICATION-REGISTER.md` lists every owed Lead-decided release unification in one place: 3 placeholder keys and 56 draft topic_label keys, each with current/release form, wave or surface, and decision source. Applied unifications are listed separately so none is applied twice. Counts unchanged: merge v8 879, pricing hold 18, placeholder 267, draft 1340.

Handoff pack note: `INTEGRATION-HANDOFF-PACK.md` is the complete current file list for Chaandni in one place: merge v8 first, then the pack map, owed decisions, and audits, with superseded files (final/revised/v2–v7) in a separate warning section. Merge only from v8. Counts unchanged: merge v8 879, pricing hold 18, placeholder 267, draft 1340.

Runbook note: `CHAANDNI-INTEGRATION-RUNBOOK.md` walks Chaandni through day one in steps 0–8, each with its expected result and what to flag on failure, ending in sign-off with counts, aliasing result, QA per section, and open flags. One rule throughout: never silently overwrite. Counts unchanged: merge v8 879, pricing hold 18, placeholder 267, draft 1340.

Conflict template note: every repo-diff conflict in one flag shape with batch header and flag rules; counts unchanged.

Checksum manifest note: 63 current files hashed; verify before integration, mismatch flagged never fixed; counts unchanged.

Sign-off template note: 9 sections, blank means not checked, Lead sign-off left empty; counts unchanged.

Completeness note: manifest expanded to cover all README deliverables and README rows added for index/source/canonical JSON, per cross-check; counts unchanged.

Stale-sweep note: three 25-file references corrected to current count (59 after sweep file joined) (README, summary, sign-off template); historical records untouched; counts unchanged.

Sweep bundle note: STALE-REFERENCE-SWEEP.md added with README row and manifest hash; manifest 59 rows; 58 references updated to 59 in same step, no loop.

Integrity note: HANDOFF.md superseded banner added pointing to v8 (879); FLAGS-RESOLUTION.md and INTERNAL-REFERENCE-INTEGRITY-CHECK.md added with README rows and hashes; manifest 61 rows; 59 references updated to 61 in same step.

Start-here note: CHAANDNI-START-HERE.md added with README row and manifest hash; manifest 62 rows; 61 references updated to 62 in same step.

Freeze note: BUNDLE-FREEZE-DECLARATION.md added with README row and manifest hash as the last pre-freeze bundle change; manifest 63 rows; 62 references updated to 63 in same step; bundle now frozen, opens only by Lead order or decided conflict flag.

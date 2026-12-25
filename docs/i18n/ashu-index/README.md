# Integration bundle — DOCNYX — Documents Intelligence (Documents OS)

For Chaandni. One map of every Arabic/English copy deliverable, the merge order, and the checks to run after merging. No new decision in this file; it only describes the existing packs. Nothing published. Film paused.

Exact name lock: **DOCNYX — Documents Intelligence (Documents OS)**, without a full stop as part of the name. Approved copy locks preserved throughout: approved definition and Arabic name, full name on first/hero mention then DOCNYX (short exception in small spaces), no pricing section or claim yet, no privacy claim without storage/retention/sharing confirmation, link later, access after approval with no timeline promise.

Master index reconciliation: 879 merge set + 18 pricing hold + 267 placeholder + 1340 draft = 2504 keys.

## Deliverables and what each file is for

| File | What it is | Use in integration |
| --- | --- | --- |
| `en.v8.json` / `ar.v8.json` | Integration-ready final v8: 879 English and 879 Arabic strings, identical key sets, no placeholders; v7 plus the 3 approved Lead-flag fixes | The merge set. This is what goes into the repo dictionary |
| `CHANGELOG-V8.md` | The 3 keys changed from v7 to v8 (approved Lead-flag fixes), old/new EN and AR; plus the draft pagination fix outside the merge set | Audit trail for v8 |
| `CHANGELOG-V7.md` | The 1 key changed from v6 to v7, old/new EN and AR | Audit trail |
| `LEAD-FLAGS-PROPOSALS.md` | Decision-ready proposals for the 5 open Lead flags; 1–3 approved and applied in v8, landmark kept, draft pagination applied | Decision record |
| `CHANGELOG-V2.md` | Every key that changed from the revised set to v2, old/new EN and AR: 4 tagline keys, 8 SEO/system correction keys; dashboard unify confirmed | Audit trail for the merge; check these 12 keys land exactly as listed |
| `HANDOFF.md` | Final-only reconcile handoff note (897 final keys before pricing hold was removed) | Background only; superseded by v2 for the actual merge |
| `EXCLUSIONS.md` | Full list of the 267 placeholder and 1340 draft keys excluded from the repo, with section counts | Confirm none of these keys enter the repo |
| `CONFLICTS.md` | Duplicate/conflict flags found in the index, nothing silently overwritten | Background for the mapping pack; superseded in detail by DUPLICATE-MAPPING |
| `PRICING-HOLD.md` | The 18 pricing keys held from merge (16 `pricing.*`, `nav.pricing`, `landing.footer_pricing`) with EN/AR | Hold list; merge only when pricing is decided |
| `DUPLICATE-MAPPING.md` | Draft canonical proposals: 109 exact-duplicate groups, 12 same-EN/different-AR groups, 11 same-AR/different-EN groups, with reasons and recommendations | Decision input for Chaandni/Lead; nothing deleted or merged yet |
| `canonical-mapping.json` | Machine-readable draft alias → canonical map (180 alias keys, 109 canonicals) | Apply only for alias keys Chaandni/Lead approve; aria-label aliases may need to stay separate for screen-reader context |
| `CANONICAL-DECISION-PROPOSALS.md` | 180 aliases grouped: A safe (130), B aria/context (21), C heading/role (24), D channel (4), E SEO title (1) | Lead decision: Group A 130 approved recommendation for Chaandni; Groups B–E 50 stay separate; mapping applies at integration, merge set v8 stays 879 |
| `QA-CHECKLIST.md` | Post-merge QA checklist sections A–J, every check with expected result, plus sign-off | Chaandni runs after merging v8; failures flagged with key and expected vs actual, never silently overwritten |
| `PLACEHOLDER-RELEASE-SEQUENCING.md` | Release waves for the 267 placeholder keys: Wave 0 runtime (156), Wave 1 auth+upload, Wave 2 support+email, Wave 3 options, Wave 4 privacy gate, Wave 5 pricing+provider+18 hold; OCR separate | Draft sequencing proposal; no decision made, pricing/privacy gates last |
| `STAGE5R-DRAFT-ARIA-READINESS.md` | Release-readiness check of the 15 draft Stage 5R aria labels (command palette 6, photo editor 9): label-in-name, landmark vs control, live-region wiring, release conditions | Draft only; neutral `command_palette_selected` wording applied in draft (تم تحديد {command}); feature confirmation stays with Chaandni/Lead |
| `DECISION-CHECKLIST.md` | 267 placeholder keys in 9 decision groups and 1340 draft keys in 6 groups; OCR noted separately | Shows what each held key waits on; decisions are Jan's |
| `WAVE1-DECISION-BRIEF.md` | 4 questions for Jan: password minimum, link expiry, max upload size, supported formats | Releases 10 placeholder keys (Group E 3 + Group F 7); no option chosen |
| `WAVE2-DECISION-BRIEF.md` | 6 questions: support email, response time, maintenance, sender identity, link destinations, receipt dependency | Group D 10 + Group H 20; receipt 5 wait on Wave 5; no option chosen |
| `WAVE3-DECISION-BRIEF.md` | 5 questions: shortcuts, theme, region/formats, accessibility, print/export | Releases 26 Group G keys; export list must match Wave 1 formats; no option chosen |
| `WAVE4-PRIVACY-GATE-BRIEF.md` | 7 confirmation questions: storage, retention/deletion, sharing, unsaved work, undo window, legal pages, plan-change policy | Group C 6; no privacy claim or policy written, gate stays closed until facts confirmed |
| `WAVE5-PRICING-GATE-BRIEF.md` | 7 questions: pricing surface, plan names, prices/currency, limits, benefits, provider, leaving test mode | Group A 36 + Group B 3 + 18 pricing-hold; no name/price/provider chosen, billing stays test mode |
| `DRAFT-GROUPS-DECISION-BRIEF.md` | 1340 draft keys in 6 groups (626 marketing/content, 300 privacy/legal/security, 277 workspace, 120 billing/commerce, 15 command palette/photo editor, 2 OCR) as ships / not now / never | No feature confirmed; Group 2 behind Wave 4 gate, Group 4 behind Wave 5 gate, OCR one fact question |
| `DECISION-SUMMARY-FOR-JAN.md` | One page, all 33 open questions from Waves 1-5 and draft groups, smallest first, gates last, keys released per question | No option chosen; answering all leaves 156 runtime-only placeholder keys |
| `COPY-STYLE-GUIDE.md` | One page of decided copy rules: name lock, terminology, tone EN/AR, punctuation, aria, length/wrap, bidi, format, status discipline, each with its audit/Lead source | For Chaandni at integration and every future pack; no new copy or claim |
| `RUNTIME-PLACEHOLDER-WIRING-SPEC.md` | Wiring rules for the 156 runtime placeholder keys: formatters, bidi isolation, Arabic plural handling, rendered EN/AR examples marked example only | For Chaandni; no value decided, no new copy or claim |
| `KEY-NAMING-CONVENTION-GUIDE.md` | Key naming rules from the 2504-key pattern: namespace, role suffixes, aria_, plural sets, common vs context duplicate rule | For Chaandni and future packs; linked to canonical Group A/B-E decision, no key renamed |
| `USER-JOURNEY-COPY-MAP.md` | Seven journey steps, landing to support, with namespaces, final/placeholder/draft status, and gap flags per step | For Chaandni so no step is missed at integration; map only, no feature confirmed |
| `duplicate-mapping/CANONICAL-MAPPING-FINAL.md` + `.json` | Final canonical mapping: Group A 130 alias to canonical, zero wording change; Groups B-E 50 context keys stay separate | For Chaandni at reconcile; aliasing happens in the repo, v8 stays 879 here |
| `decision-checklist/DECISION-IMPACT-TRACKER.md` | Per decision (Wave 1-5, OCR, draft groups): keys that open, files updated, count movement, release check | For Chaandni so release starts immediately when an answer arrives; no option chosen |
| `GLOSSARY-FINAL.md` | Final glossary in one place: 22 term.* keys plus settled variants EN/AR, each with its source decision | For Chaandni; no term changed, new synonym needs a Lead decision |
| `EMAIL-COPY-RELEASE-READINESS.md` | 20 email.* keys: wording ready, held by Wave 1 expiry, Wave 2 sender/links/support, Wave 5 receipt; two release-day wording checks | Lead decision: both checks unify at release with changelog, no change now |
| `PLACEHOLDER-TONE-AUDIT.md` | 267 placeholder keys tone-checked; 3 release-day unifications (2 يرجى keys, verify button), role-based patterns kept | Lead decision: all 3 unify at release with changelog; FAQ حد الاستخدام question stays; no change now |
| `DRAFT-TONE-AUDIT.md` | 1340 draft keys tone-checked; no يرجى/dialect/blame; 56 topic_label keys to التصنيف at release | Lead decision: unify on ships-marked surfaces with changelog; no change now |
| `RELEASE-DAY-UNIFICATION-REGISTER.md` | All owed Lead-decided release unifications: 3 placeholder keys + 56 draft topic_label keys, with wave/surface and decision source | Apply in the same release as each key, changelog old/new, strike applied rows |
| `INTEGRATION-HANDOFF-PACK.md` | Complete current file list for Chaandni: merge set, pack map, owed decisions, audits, superseded warning | Merge only v8; never merge from superseded final/revised/v2–v7 files |
| `CHAANDNI-INTEGRATION-RUNBOOK.md` | First-day runbook steps 0–8: verify, diff, merge v8, Group A aliasing, runtime wiring, QA A–J, accessibility, sign-off | Flag every mismatch with key/expected/actual; never silently overwrite |
| `FORMAT-GUIDE.md` | Date, number, currency, plural and bidi-isolation rules for EN/AR | Apply in formatters when wiring runtime values |
| `CHANGELOG-V3.md` | The 11 keys changed from v2 to v3 (approved terminology unifications), old/new EN and AR | Audit trail |
| `CHANGELOG-V4.md` | The 7 keys changed from v3 to v4 (approved aria-label fixes), old/new EN and AR | Audit trail |
| `CHANGELOG-V5.md` | The 2 keys changed from v4 to v5 (approved capitalisation fix), old/new EN and AR | Audit trail |
| `CHANGELOG-V6.md` | The 11 keys changed from v5 to v6 (approved Arabic tone unification), old/new EN and AR | Audit trail |
| `TERMINOLOGY-AUDIT.md` | Glossary consistency audit: 22 terms consistent; 9 unifications approved and applied in v3; 3 flags (Topic/Subject label, Check/Verify email, `term.limit` scope) stay flagged | Decision record; flags wait on Lead |
| `ARIA-AUDIT.md` | Aria-label audit: 8 label-in-name mismatches; 7 approved and applied in v4; `guide_article.toc_aria` landmark stays as is by Lead decision | Decision record |
| `PUNCTUATION-AUDIT.md` | Punctuation/capitalisation audit: set consistent; 2 keys approved and applied in v5 | Decision record |
| `ARABIC-TONE-AUDIT.md` | Arabic tone audit: no dialect, no stiff officialese; 11 يرجى keys approved for direct imperative, applied in v6 | Decision record |
| `ENGLISH-TONE-AUDIT.md` | English tone audit: plain and friendly; 1 key approved, applied in v7 | Decision record |
| `LENGTH-AUDIT.md` | Length/mobile truncation audit: risk low, Arabic length matches English; current wording stays, wrapping allowed (Lead decision) | Integration note: buttons grow/wrap, headings never ellipsis-truncate |
| `BIDI-AUDIT.md` | Bidi/placeholder audit of the 267 placeholder strings: sets identical EN/AR, positions natural; risk is runtime insertion | Integration rule: isolate every inserted value (`<bdi>` / FSI…PDI); strings are not edited |
| `FINAL-SUMMARY.md` | One-page final summary: counts, integration order, verification steps | Start here |


Superseded files, do not merge from these: `en.v7.json` / `ar.v7.json` (879, before the Lead-flag fixes), `en.v6.json` / `ar.v6.json` (879, before the English tone fix), `en.v5.json` / `ar.v5.json` (879, before the Arabic tone unification), `en.v4.json` / `ar.v4.json` (879, before the capitalisation fix), `en.v3.json` / `ar.v3.json` (879, before the approved aria-label fixes), `en.v2.json` / `ar.v2.json` (879, before the approved terminology unifications), `en.final.json` / `ar.final.json` (897, before pricing hold; 8 SEO/system values corrupted by table parsing) and `en.revised.json` / `ar.revised.json` (879, same 8 corrupted values, before taglines). v2 was generated directly from the source dictionary and corrects all of that.

## Integration order

1. Merge `en.v8.json` and `ar.v8.json` (879 keys each) into the repo dictionary. Compare against the repo's existing dictionary first; where a key already exists with different wording, flag it rather than silently overwriting.
2. Confirm the 3 changed keys from `CHANGELOG-V8.md` landed exactly, and the 12 earlier changed keys from `CHANGELOG-V2.md`: 4 taglines (`seo.home_title`, `social.title`, `landing.footer_line`, `nav.footer_line`) and the 8 corrected SEO/system titles (for example `seo.guides_title`: "Guides | DOCNYX" / "الأدلة | DOCNYX").
3. Hold everything else out: 18 pricing keys (`PRICING-HOLD.md`), 267 placeholder keys and 1340 draft keys (`EXCLUSIONS.md`). None of these enter the repo in this merge.
4. Canonical mapping: Lead decision recorded in `CANONICAL-DECISION-PROPOSALS.md` — Group A 130 safe aliases are the approved recommendation for Chaandni; Groups B–E 50 context keys (aria, heading/role, channel, SEO title) stay separate. For each Group A alias applied, point the alias key at its canonical key from `canonical-mapping.json` (or replace usages, per repo convention). Nothing is deleted by the mapping itself; merge set v8 stays 879.
5. Wire runtime values using `FORMAT-GUIDE.md` and the isolation rule in `BIDI-AUDIT.md` (wrap each inserted value in `<bdi>` / FSI…PDI), and the wrapping notes in `LENGTH-AUDIT.md` when placeholder keys are released later: 156 of the 267 placeholder keys need no decision, only app-filled values (names, counts, dates, filenames). The rest wait on the decisions in `DECISION-CHECKLIST.md`.
6. Release held keys only as their decisions land: pricing after pricing is decided, privacy/retention copy after storage/retention/sharing confirmation, OCR FAQ after OCR live status is confirmed, and so on per the checklist groups.

## Verification steps after merge

Run these against the merged repo dictionary:

1. Key counts: EN and AR each contain the 879 v8 keys; key sets identical between languages; no key from `EXCLUSIONS.md` or `PRICING-HOLD.md` present from this bundle.
2. Placeholder check: no merged v8 string contains a `{placeholder}` token.
3. Name lock check: the full name appears exactly as "DOCNYX — Documents Intelligence (Documents OS)" with no full stop as part of the name; Arabic name "ذكاء المستندات (نظام تشغيل المستندات)" where the full Arabic name is used.
4. Dashboard term check: Arabic dashboard wording is "لوحة التحكم" everywhere; "لوحة المعلومات" appears nowhere.
5. Tagline check: `seo.home_title` and `social.title` equal the full locked name (EN) and Arabic name (AR); footer lines match `CHANGELOG-V2.md`.
6. SEO/system title check: the 8 corrected titles match v7 exactly in both languages, including the `|` separator (for example "Guides | DOCNYX" / "الأدلة | DOCNYX"); no bilingual mirror applied.
7. Pricing check: no pricing key, price, plan name or pricing claim from this bundle in the merged dictionary; billing copy that is merged keeps its test-mode, no-real-charge wording.
8. Privacy check: no privacy, retention or sharing claim from this bundle beyond the approved locks.
9. Alias check (only if canonical mapping was applied): only Group A 130 aliases applied, Groups B–E 50 keys still separate; every applied alias resolves to its canonical key, no self-maps, no alias points to a key outside the merged set.
10. Full post-merge pass: run `QA-CHECKLIST.md` sections A–J; every check has an expected result, and any failure is flagged with key and expected vs actual.
11. Placeholder release: follow `PLACEHOLDER-RELEASE-SEQUENCING.md` waves as decisions land; privacy (Wave 4) and pricing/provider (Wave 5) gates last.
| `CONFLICT-FLAG-TEMPLATE.md` | Repo-diff conflict shape: one flag per key (surface, repo/v8 EN/AR, difference, empty Lead decision), batch header, no silent overwrite |
| `CHECKSUM-MANIFEST.md` | SHA-256 + byte size for 63 current bundle files; mismatch = flag, never fix; superseded files deliberately absent |
| `STALE-REFERENCE-SWEEP.md` | Stale-reference sweep record; three 25-file references corrected to current count |
| `INTERNAL-REFERENCE-INTEGRITY-CHECK.md` | Internal reference integrity check record; HANDOFF superseded banner applied |
| `CHAANDNI-START-HERE.md` | Chaandni start-here one-page: 9 steps in order with stop/flag conditions |
| `BUNDLE-FREEZE-DECLARATION.md` | Bundle frozen at the 63-row manifest set; opens only by Lead order or decided Chaandni conflict flag | Hash refresh only under freeze; records filled with actuals |
| `flags-resolution/FLAGS-RESOLUTION.md` | Pricing-hold decision record, dashboard unify, tagline proposals |
| `INTEGRATION-SIGNOFF-TEMPLATE.md` | End-of-integration sign-off: manifest result, counts, aliasing, QA A–J per section, open flags, stayed-out list, empty Lead sign-off |
| `INDEX.md` | Master index: all 2504 keys with status (897 final, 267 placeholder, 1340 draft) |
| `en.json` + `ar.json` | Source dictionaries, 2504 keys each; generate JSON from these, never from the Markdown table |
| `duplicate-mapping/CANONICAL-MAPPING-FINAL.json` | Machine-readable Group A alias map (130), beside the `.md` |
| `BUNDLE-COMPLETENESS-CROSSCHECK.md` | README vs manifest cross-check: gaps flagged, then closed by Lead decision |

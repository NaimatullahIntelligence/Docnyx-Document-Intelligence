# DOCNYX — Documents Intelligence (Documents OS)
## Integration handoff pack refresh

Complete current file list for Chaandni, one place. No new claim; counts are merge v8 879, pricing hold 18, placeholder 267, draft 1340, master index 2504. Exact name lock above, without a full stop. Nothing published; film paused. Billing stays in test mode; no pricing, privacy, or launch claim is added anywhere in this pack.

## Merge these

| File | Its job |
|---|---|
| `integration-v8/en.v8.json` | The merge set: 879 final English strings, no placeholders, pricing hold excluded |
| `integration-v8/ar.v8.json` | The merge set: 879 final Arabic strings, identical key set to English |
| `integration-v8/CHANGELOG-V8.md` | What changed from v7 to v8 (3 Arabic keys), old/new |

## Map of the pack

| File | Its job |
|---|---|
| `integration-bundle/README.md` | Bundle map: every deliverable, integration order, verification steps |
| `integration-bundle/FINAL-SUMMARY.md` | One-page summary: counts, version steps, gates, release notes |
| `INDEX.md` | Master index: all 2504 keys EN/AR with final/placeholder/draft status |
| `en.json` / `ar.json` | Source dictionaries for all 2504 keys; generate JSON from these, never by parsing the index table |
| `integration-bundle/QA-CHECKLIST.md` | Post-merge checks A–J with expected results and sign-off rule |
| `duplicate-mapping/CANONICAL-MAPPING-FINAL.md` + `.json` | Group A 130 safe aliases approved for integration; Groups B–E 50 context keys stay separate |
| `COPY-STYLE-GUIDE.md` | All audit rules in one page, for integration and future packs |
| `GLOSSARY-FINAL.md` | 22 term keys plus settled variants, each with its source decision |
| `FORMAT-GUIDE.md` | Date, number, currency, plural, and bidi formatting rules |
| `RUNTIME-PLACEHOLDER-WIRING-SPEC.md` | How each placeholder type is wired: formatter, bidi isolation, Arabic plurals |
| `KEY-NAMING-CONVENTION-GUIDE.md` | Naming rules from the 2504-key pattern; when a context key stays separate |
| `USER-JOURNEY-COPY-MAP.md` | Copy per journey step with status and gap flags |
| `flags-resolution/PRICING-HOLD.md` | The 18 pricing keys held from merge until pricing is decided |

## Decisions still owed (no option chosen anywhere)

| File | Its job |
|---|---|
| `decision-checklist/DECISION-SUMMARY-FOR-JAN.md` | All 33 questions on one page, smallest first, gates last |
| `decision-checklist/DECISION-CHECKLIST.md` | 267 placeholder keys grouped by decision, plus draft groups |
| `decision-checklist/PLACEHOLDER-RELEASE-SEQUENCING.md` | Release waves 0–5 plus OCR, in dependency order |
| `decision-checklist/WAVE1-DECISION-BRIEF.md` | Password length, link expiry, max file size, supported formats |
| `decision-checklist/WAVE2-DECISION-BRIEF.md` | Support email, response time, maintenance, email sender/links |
| `decision-checklist/WAVE3-DECISION-BRIEF.md` | Shortcuts, theme, region, accessibility options, print/export |
| `decision-checklist/WAVE4-PRIVACY-GATE-BRIEF.md` | Storage/retention/sharing facts; gate stays closed until confirmed |
| `decision-checklist/WAVE5-PRICING-GATE-BRIEF.md` | Pricing surface, plans, prices, limits, provider, leaving test mode |
| `decision-checklist/DRAFT-GROUPS-DECISION-BRIEF.md` | 1340 draft keys in six groups: ships / not now / never per surface |
| `decision-checklist/DECISION-IMPACT-TRACKER.md` | Per decision: keys opened, files updated, count change, release check |

## Audits and readiness (report only, no change pending in strings)

| File | Its job |
|---|---|
| `EMAIL-COPY-RELEASE-READINESS.md` | 20 email keys: ready wording, held conditions, release order |
| `tone-audit/PLACEHOLDER-TONE-AUDIT.md` | 267 placeholder keys tone-checked; 3 release-day unifications |
| `tone-audit/DRAFT-TONE-AUDIT.md` | 1340 draft keys tone-checked; 56 topic labels at release |
| `RELEASE-DAY-UNIFICATION-REGISTER.md` | Every owed unification: 3 placeholder + 56 draft, wave/surface, decision source |
| `aria-audit/STAGE5R-DRAFT-ARIA-READINESS.md` | 15 draft command-palette/photo-editor labels, readiness per label |
| `terminology-audit/TERMINOLOGY-AUDIT.md` | Glossary consistency; source of the v3 unifications and v8 splits |
| `aria-audit/ARIA-AUDIT.md` | Label-in-name audit; source of the v4 fixes |
| `punctuation-audit/PUNCTUATION-AUDIT.md` | Punctuation/capitalisation; source of the v5 fixes |
| `arabic-tone-audit/ARABIC-TONE-AUDIT.md` | Arabic formality; source of the v6 direct-imperative unification |
| `english-tone-audit/ENGLISH-TONE-AUDIT.md` | English plain language; source of the v7 fix |
| `length-audit/LENGTH-AUDIT.md` | Mobile length check; Lead decision: wording stays, wrapping allowed |
| `bidi-audit/BIDI-AUDIT.md` | Placeholder parity and runtime bidi isolation notes |
| `lead-flags/LEAD-FLAGS-PROPOSALS.md` | Open-flag proposals behind the v8 splits; landmark stays |
| `duplicate-mapping/DUPLICATE-MAPPING.md` + `canonical-mapping.json` | Full duplicate/conflict mapping behind the canonical final |
| `duplicate-mapping/CANONICAL-DECISION-PROPOSALS.md` | Group A–E recommendations behind the Lead canonical decision |
| `reconcile-handoff/HANDOFF.md` | Original final-only reconcile handoff and its flags |
| `reconcile-handoff/EXCLUSIONS.md` | 267 placeholder + 1340 draft keys excluded from merge, full lists |
| `reconcile-handoff/CONFLICTS.md` | Duplicate/conflict flags as first detected, nothing overwritten |
| `flags-resolution/FLAGS-RESOLUTION.md` | Pricing-hold decision record, dashboard unify, tagline proposals |

## ⚠ Superseded — do not merge from these

| File | Why superseded |
|---|---|
| `reconcile-handoff/en.final.json` / `ar.final.json` | First 897-key set; contains the 18 pricing-hold keys and 8 values corrupted by Markdown-table parsing (see CHANGELOG-V2) |
| `flags-resolution/en.revised.json` / `ar.revised.json` | 879-key revised set before taglines and the SEO correction |
| `integration-v2/` … `integration-v7/` (`en.vN.json`, `ar.vN.json`) | Each replaced by the next version; their changelogs remain the record of what changed at each step |
| `build_index.py` | Generator/validator for the index and source dictionaries; a tool, not a deliverable |

## Integration order, briefly

1. Merge `en.v8.json` / `ar.v8.json` (879 keys each). Pricing hold, placeholder, and draft keys stay out.
2. Apply canonical Group A aliasing in the repo; Groups B–E stay separate. No wording changes.
3. Wire the 156 runtime placeholder keys per the wiring spec (formatters, bidi isolation, Arabic plurals).
4. Run QA checklist A–J. Flag failures with key and expected vs actual; never silently overwrite.
5. Release waves only as decisions arrive, applying the unification register in the same release as each key, with changelog and refreshed counts.

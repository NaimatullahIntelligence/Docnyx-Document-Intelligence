# Bundle freeze declaration — DOCNYX — Documents Intelligence (Documents OS)

The integration bundle is **frozen** at the 63-row checksum manifest set listed below. Nothing published. Film paused.

Counts at freeze: merge v8 879, pricing hold 18, placeholder 267, draft 1340. Master index 2504 (897 final). Billing test mode, no live charges.

## What freeze means

- No new file, no wording change, no count change, and no new claim enters the bundle except by **Lead order** or by a **Chaandni conflict flag** decided by the Lead.
- A decision arriving for pricing, placeholder, draft, OCR, or a release-day unification opens only its own keys, in the same release, with a changelog entry. It does not unfreeze anything else.
- Superseded sets (final/revised/v2–v7) stay superseded and outside the manifest. The merge set stays v8, 879 keys.

## What may still change under freeze

- **Hash refresh only**: if a file changes under one of the two openings above, its manifest hash and size are refreshed in the same step, the row count references are updated in the same step if a file is added, and Chaandni verifies against the newest manifest.
- Records of integration itself: conflict flags, QA results, and the sign-off are filled with actual results. Filling a record is not a bundle change.

## What may not change under freeze

- Wording in any frozen file, including "small" fixes, without a Lead order or decided conflict flag.
- The manifest row set, the README rows, or the counts, silently or as a side effect.
- Test-mode wording, pricing/privacy/launch claims, and the exact name lock: DOCNYX — Documents Intelligence (Documents OS), no full stop.

## Frozen set — 63 files

1. `integration-v8/en.v8.json`
2. `integration-v8/ar.v8.json`
3. `integration-v8/CHANGELOG-V8.md`
4. `INDEX.md`
5. `en.json`
6. `ar.json`
7. `integration-bundle/README.md`
8. `integration-bundle/FINAL-SUMMARY.md`
9. `integration-bundle/QA-CHECKLIST.md`
10. `duplicate-mapping/CANONICAL-MAPPING-FINAL.md`
11. `duplicate-mapping/CANONICAL-MAPPING-FINAL.json`
12. `CHAANDNI-INTEGRATION-RUNBOOK.md`
13. `INTEGRATION-HANDOFF-PACK.md`
14. `CONFLICT-FLAG-TEMPLATE.md`
15. `INTEGRATION-SIGNOFF-TEMPLATE.md`
16. `COPY-STYLE-GUIDE.md`
17. `GLOSSARY-FINAL.md`
18. `FORMAT-GUIDE.md`
19. `RUNTIME-PLACEHOLDER-WIRING-SPEC.md`
20. `KEY-NAMING-CONVENTION-GUIDE.md`
21. `USER-JOURNEY-COPY-MAP.md`
22. `RELEASE-DAY-UNIFICATION-REGISTER.md`
23. `EMAIL-COPY-RELEASE-READINESS.md`
24. `decision-checklist/DECISION-SUMMARY-FOR-JAN.md`
25. `decision-checklist/DECISION-IMPACT-TRACKER.md`
26. `flags-resolution/PRICING-HOLD.md`
27. `terminology-audit/TERMINOLOGY-AUDIT.md`
28. `aria-audit/ARIA-AUDIT.md`
29. `punctuation-audit/PUNCTUATION-AUDIT.md`
30. `arabic-tone-audit/ARABIC-TONE-AUDIT.md`
31. `english-tone-audit/ENGLISH-TONE-AUDIT.md`
32. `length-audit/LENGTH-AUDIT.md`
33. `bidi-audit/BIDI-AUDIT.md`
34. `tone-audit/PLACEHOLDER-TONE-AUDIT.md`
35. `tone-audit/DRAFT-TONE-AUDIT.md`
36. `integration-v2/CHANGELOG-V2.md`
37. `integration-v3/CHANGELOG-V3.md`
38. `integration-v4/CHANGELOG-V4.md`
39. `integration-v5/CHANGELOG-V5.md`
40. `integration-v6/CHANGELOG-V6.md`
41. `integration-v7/CHANGELOG-V7.md`
42. `lead-flags/LEAD-FLAGS-PROPOSALS.md`
43. `reconcile-handoff/HANDOFF.md`
44. `reconcile-handoff/EXCLUSIONS.md`
45. `reconcile-handoff/CONFLICTS.md`
46. `duplicate-mapping/DUPLICATE-MAPPING.md`
47. `duplicate-mapping/canonical-mapping.json`
48. `duplicate-mapping/CANONICAL-DECISION-PROPOSALS.md`
49. `decision-checklist/DECISION-CHECKLIST.md`
50. `decision-checklist/PLACEHOLDER-RELEASE-SEQUENCING.md`
51. `decision-checklist/WAVE1-DECISION-BRIEF.md`
52. `decision-checklist/WAVE2-DECISION-BRIEF.md`
53. `decision-checklist/WAVE3-DECISION-BRIEF.md`
54. `decision-checklist/WAVE4-PRIVACY-GATE-BRIEF.md`
55. `decision-checklist/WAVE5-PRICING-GATE-BRIEF.md`
56. `decision-checklist/DRAFT-GROUPS-DECISION-BRIEF.md`
57. `aria-audit/STAGE5R-DRAFT-ARIA-READINESS.md`
58. `BUNDLE-COMPLETENESS-CROSSCHECK.md`
59. `STALE-REFERENCE-SWEEP.md`
60. `flags-resolution/FLAGS-RESOLUTION.md`
61. `INTERNAL-REFERENCE-INTEGRITY-CHECK.md`
62. `CHAANDNI-START-HERE.md`
63. `BUNDLE-FREEZE-DECLARATION.md` (this declaration; adding it was the last pre-freeze bundle change)

Plus the two self-files that cannot list themselves: `integration-bundle/README.md` and `CHECKSUM-MANIFEST.md`. README and manifest differ only on those two; zero gap.

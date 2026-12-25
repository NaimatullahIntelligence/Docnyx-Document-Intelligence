# DOCNYX — Documents Intelligence (Documents OS)
## Stale-reference sweep — bundle docs

Exact name lock above, without a full stop. Counts: merge v8 879, pricing hold 18, placeholder 267, draft 1340. No new claim; nothing published; film paused.

Report only. Nothing below was fixed; every stale reference is flagged with file and line for Lead decision.

Scope: every `.md` file in the 58-row manifest. Searched for old manifest sizes (25/26 files), old counts, and superseded file names presented as current.

## Stale — flag ⚠ (3)

1. `integration-bundle/README.md:91` — "SHA-256 + byte size for **25 current bundle files**". The manifest now has **58 rows**. The row understates coverage; Chaandni could think only 25 files are verifiable.
2. `integration-bundle/FINAL-SUMMARY.md:82` — "Checksum manifest note: **25 current files hashed**". Same stale number. The later completeness note (line 86) says the manifest expanded but does not give the new number, so 25 is the only figure a reader sees.
3. `INTEGRATION-SIGNOFF-TEMPLATE.md:16` — "Files checked against CHECKSUM-MANIFEST.md: `<n>` **of 25**". The denominator is now **58**. Left as-is, a complete verification would read "58 of 25".

Suggested fix (not applied): change all three to 58, then refresh manifest hashes for the three edited files. One small bundle note.

## Checked and correct — not stale

- **Counts everywhere current:** 879 merge v8, 18 pricing hold, 267 placeholder, 1340 draft, 2504 master index (897 final), 156 runtime, 130 Group A / 50 Groups B–E — consistent across README, summary, QA, runbook, handoff pack, templates, guides, briefs, audits, register.
- **Superseded names always labelled superseded:** README line 64 and summary line 16 ("do not merge from them"), handoff pack lines 75–76 (final/revised described as first/earlier sets with their faults), cross-check lines 36/49. No doc presents final/revised/v2–v7 as the current merge set.
- **Historical references correctly historical:** audits name the version they audited (terminology v2, aria v3, punctuation v4, Arabic tone v5, English tone v6, length v7); changelogs V2–V7 describe their own step; reconcile HANDOFF/CONFLICTS describe the 897-key first handoff; decision checklist line 110 "Final merge set (v2)" was true when written and sits in a dated record — flagged here only so Lead can decide whether dated records stay untouched (recommended: yes, they are history, and the README/summary/handoff pack all point to v8 as current).
- **Cross-check file's own old numbers** (52 rows, 26 manifest, 32/5/21, 57-row suggestion) are the before-picture, closed by its re-check section (56 rows/58 files, zero gap). Correct as a record.
- **Wave arithmetic** (267 → 257 → 232 → 206 → 202 → 156) is future-conditional in every brief, never stated as done.

## Bottom line for Lead

Three one-number fixes (25 → 58) in README, summary, sign-off template, then manifest hash refresh. Everything else checked is current or correctly historical. Counts unchanged either way.

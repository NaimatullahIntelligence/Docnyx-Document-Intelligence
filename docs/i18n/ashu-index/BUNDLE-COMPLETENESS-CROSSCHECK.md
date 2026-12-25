# DOCNYX — Documents Intelligence (Documents OS)
## Bundle completeness cross-check — README vs checksum manifest

Exact name lock above, without a full stop. Counts: merge v8 879, pricing hold 18, placeholder 267, draft 1340. No new claim; nothing published; film paused.

Report only. Nothing below was fixed; every gap is flagged for Lead decision.

## Method

- README deliverable rows: 52 rows naming 53 files (one row names two files).
- Manifest rows: 26 files.
- Compared by filename, both directions.

## Direction 1 — in README, not in manifest: 32 files ⚠ FLAG

These README deliverables have no hash in the manifest, so Chaandni cannot verify she received the exact current version:

- Audits (8): `TERMINOLOGY-AUDIT.md`, `ARIA-AUDIT.md`, `PUNCTUATION-AUDIT.md`, `ARABIC-TONE-AUDIT.md`, `ENGLISH-TONE-AUDIT.md`, `LENGTH-AUDIT.md`, `BIDI-AUDIT.md`, `STAGE5R-DRAFT-ARIA-READINESS.md`
- Tone audits (2): `PLACEHOLDER-TONE-AUDIT.md`, `DRAFT-TONE-AUDIT.md`
- Version record (7): `CHANGELOG-V2.md` … `CHANGELOG-V7.md`, `LEAD-FLAGS-PROPOSALS.md`
- Reconcile/mapping record (6): `HANDOFF.md`, `EXCLUSIONS.md`, `CONFLICTS.md`, `DUPLICATE-MAPPING.md`, `canonical-mapping.json`, `CANONICAL-DECISION-PROPOSALS.md`
- Decision briefs (8): `DECISION-CHECKLIST.md`, `PLACEHOLDER-RELEASE-SEQUENCING.md`, `WAVE1-DECISION-BRIEF.md` … `WAVE5-PRICING-GATE-BRIEF.md`, `DRAFT-GROUPS-DECISION-BRIEF.md`
- The manifest itself (1): `CHECKSUM-MANIFEST.md` — expected: a file cannot carry its own hash. Not a gap; noted for completeness.

Suggested Lead decision (not applied): either extend the manifest to all 52 README deliverables (manifest grows to 57 rows: 26 current + 31 above, excluding itself), or mark these 31 in the README as reference/record files outside checksum verification. Until decided, Chaandni can verify 26 files by hash and the other 31 only by name.

## Direction 2 — in manifest, no README deliverable row: 5 files ⚠ FLAG

- `INDEX.md`, `en.json`, `ar.json` — the master index and source dictionary. They are hashed but have no deliverable row of their own in the README table (they are mentioned in README prose). Suggested: add a row so the table is the complete map.
- `duplicate-mapping/CANONICAL-MAPPING-FINAL.json` — the README row names the `.md`; the machine-readable `.json` beside it is hashed but not rowed. Suggested: name both in the row.
- `integration-bundle/README.md` — the README cannot row itself; expected, like the manifest. Not a gap; noted for completeness.

## What matches

- 21 files are in both, including the whole merge set (`en.v8.json`, `ar.v8.json`, `CHANGELOG-V8.md`), runbook, handoff pack, conflict template, sign-off template, canonical final MD, style guide, glossary, format guide, wiring spec, naming guide, journey map, register, email readiness, decision summary/tracker, QA checklist, final summary, pricing hold.
- Superseded sets (`en.final/ar.final`, `en.revised/ar.revised`, `en.v2–v7/ar.v2–v7`) appear in README prose only as superseded warnings and are correctly absent from the manifest.
- No file is in the manifest under a name the README never mentions anywhere.

## Bottom line for Lead

Two decisions, nothing changed yet: (1) extend manifest to cover the 31 unhashed README deliverables or mark them reference-only; (2) add README rows for index/source/canonical JSON. Counts unchanged either way.

## Re-check after Lead decisions — zero gap

- README: 56 deliverable rows naming 58 files. Manifest: 58 rows.
- README-only: `CHECKSUM-MANIFEST.md` (the manifest cannot carry its own hash — not a gap).
- Manifest-only: `integration-bundle/README.md` (the README does not row itself — not a gap).
- Every other file is in both. All 58 hashes and sizes re-verified against the files on disk: zero mismatches.
- Superseded sets remain absent from the manifest. Counts unchanged: merge v8 879, pricing hold 18, placeholder 267, draft 1340.

# Chaandni start here — DOCNYX — Documents Intelligence (Documents OS)

One page, in order. This page adds no claim; it only points at the existing docs. Nothing published. Film paused.

Counts throughout: merge v8 879, pricing hold 18, placeholder 267, draft 1340. Master index 2504 (897 final). Billing stays test mode, no live charges.

## Read and do, in this order

1. **`integration-bundle/README.md`** — the map: every deliverable, what is current, what is superseded.
   Stop/flag if: a file you received is not listed, or a listed file is missing.
2. **`CHAANDNI-INTEGRATION-RUNBOOK.md`** — day-one steps 0–8, each with its expected result.
   Stop/flag if: any step's result differs from its expected result. Never silently overwrite.
3. **`INTEGRATION-HANDOFF-PACK.md`** — the complete current file list, decisions still owed, superseded warning.
   Stop/flag if: you are about to merge from anything other than v8. Final/revised/v2–v7 are superseded, record only.
4. **Verify `CHECKSUM-MANIFEST.md`** — SHA-256 and size for every bundle file, against the newest manifest you received.
   Stop/flag if: any hash or size mismatches. A mismatch is a flag, never a fix; ask for a reissued manifest.
5. **Merge v8 only** — `integration-v8/en.v8.json` + `integration-v8/ar.v8.json`, 879 keys each.
   Stop/flag if: key sets differ between EN and AR, a placeholder appears, or a repo value conflicts. Conflicts go on `CONFLICT-FLAG-TEMPLATE.md`, one flag per key, both languages together.
6. **Aliases** — `duplicate-mapping/CANONICAL-MAPPING-FINAL.md` (+ `.json`): Group A 130 aliases approved to map to their canonical key, zero wording change. Groups B–E (50 keys) stay separate.
   Stop/flag if: an alias would change wording, or a B–E key looks mergeable. It is not, by Lead decision.
7. **Runtime wiring** — `RUNTIME-PLACEHOLDER-WIRING-SPEC.md` and `FORMAT-GUIDE.md`: bidi isolation for runtime values inside Arabic, locale formatters, Western digits, Arabic plural forms, missing value hides the element.
   Stop/flag if: a runtime value would render unisolated, or a formatter is unavailable for a value type.
8. **QA** — `integration-bundle/QA-CHECKLIST.md`, sections A–J, recording actual results.
   Stop/flag if: any check fails. Record section, key, expected, actual. A blank is not a pass.
9. **Sign off** — `INTEGRATION-SIGNOFF-TEMPLATE.md`: manifest result, counts as landed, aliasing, wiring, QA per section, open flags, stayed-out list.
   Stop/flag if: a line cannot be filled with an actual result. Open flags travel with the sign-off; re-sign after any later merge.

## What stays out after day one

Pricing hold 18 keys, placeholder 267, draft 1340, OCR copy, and the release-day unifications in `RELEASE-DAY-UNIFICATION-REGISTER.md` — each enters only with its decision, in the same release as its key, with a changelog entry. Test-mode wording stays until leaving test mode is decided explicitly. Decisions still owed are framed in `decision-checklist/DECISION-SUMMARY-FOR-JAN.md`; no option is chosen there.

Exact name lock, no full stop: DOCNYX — Documents Intelligence (Documents OS)

# Internal reference integrity check — DOCNYX — Documents Intelligence (Documents OS)

Scope: every backticked file name (`.md`/`.json`/`.py`) referenced inside the `.md` files of the 59-row checksum manifest, checked against the manifest itself. Nothing fixed; flags only. Nothing published. Film paused.

Counts unchanged: merge v8 879, pricing hold 18, placeholder 267, draft 1340.

## Result

- Distinct file references found: 116
- Resolve to a manifest file (by full path or unique basename): 94
- Unresolved against the manifest: 22, classified below
- No reference points to a file that does not exist on disk.

## ⚠ Flag 1 — one reference reads as current but is superseded

- `reconcile-handoff/HANDOFF.md:28` — "Merge only `en.final.json` / `ar.final.json`."
  This is the dated first-handoff record (897 keys), and README, FINAL-SUMMARY and the handoff pack all label it superseded and name v8 (879) as the only merge set. But HANDOFF.md itself carries no superseded banner, so read alone it instructs merging the wrong set. Suggested fix (not applied): one banner line at the top of HANDOFF.md — "Historical record — superseded by integration v8 (879); do not merge from this handoff" — then refresh its manifest hash.

## Correctly labelled, not flags

- Superseded merge sets named as superseded/do-not-merge: `en.final.json`/`ar.final.json`, `en.revised.json`/`ar.revised.json`, `en.v2.json`…`en.v7.json` and Arabic pairs — `integration-bundle/README.md:64`, `INTEGRATION-HANDOFF-PACK.md:75-77`. These files exist on disk and are correctly absent from the manifest.
- Historical changelog references to their own version's files: `integration-v2/CHANGELOG-V2.md:7,35`.
- Pattern reference `en.vN.json`/`ar.vN.json` (`INTEGRATION-HANDOFF-PACK.md:77`) — a naming pattern, not a file.
- `build_index.py` (`INTEGRATION-HANDOFF-PACK.md:78`) — labelled "a tool, not a deliverable", correctly outside the manifest.
- `flags-resolution/FLAGS-RESOLUTION.md` (`INTEGRATION-HANDOFF-PACK.md:69`) — exists on disk as the pricing-hold decision record; it is referenced as a record, not as a current merge input, and is not in the manifest. Noted for the Lead: either add it to the bundle (README row + hash, manifest 60) or leave as record-only.

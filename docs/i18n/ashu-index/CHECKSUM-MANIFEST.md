# DOCNYX — Documents Intelligence (Documents OS)
## Deliverable checksum manifest

Exact name lock above, without a full stop. Counts: merge v8 879, pricing hold 18, placeholder 267, draft 1340. No new claim; nothing published; film paused.

Chaandni: hash every received file before integration (step 0 of the runbook). If any hash or size differs, you do not have the exact current file — flag it by filename with expected vs actual, and do not substitute an older version or repair it locally.

## How to verify

```bash
sha256sum <file>        # Linux
shasum -a 256 <file>    # macOS
```

Compare the full 64-character hash and the byte size. A match on size alone is not a match.

## Files

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `integration-v8/en.v8.json` | 47657 | `b00f2afc44ed621015f53939509261f6769c4ced12b9e3da21f368f181a64a45` |
| `integration-v8/ar.v8.json` | 60427 | `5434d480018ca7d9ad30267da8ae8ac743a979e1784bfa065ba34ea4b62e3438` |
| `integration-v8/CHANGELOG-V8.md` | 1270 | `d02c19700b4a449c050f7b687a98b37f21000f15a39c786324cf4c34fe635fbd` |
| `INDEX.md` | 349942 | `51de5939d4de3bb4cb38fb1213294f799b9d543cfc915c1023283806a7cf5477` |
| `en.json` | 138718 | `6065e5bf17cf8ad020f43c365ddded9471860f82a84f4e1c0ef1f9c3aadc7531` |
| `ar.json` | 172323 | `47b8e406ccf56e3aa404b03d58e4bcb171b8d2b0d9a75796c3c480618d85d1bb` |
| `integration-bundle/README.md` | 16148 | `06ffb2845027775a3d5b575925d3321c798c8ec7570482e1fcb44cd17b27a812` |
| `integration-bundle/FINAL-SUMMARY.md` | 10395 | `a3dec099f8219722b03e908a441b3e6b162dc72b1eec46026281f79cf3f63b4e` |
| `integration-bundle/QA-CHECKLIST.md` | 7139 | `dee1cac6392d72dedaeff8f6597aee62d1ad443462eb88abd38b6963339975fe` |
| `duplicate-mapping/CANONICAL-MAPPING-FINAL.md` | 16531 | `547899b097ad147d06f79f3c459f360f32af42a8ef1e1c53f1884545cecb7458` |
| `duplicate-mapping/CANONICAL-MAPPING-FINAL.json` | 9105 | `12b0c7c3d2d5bb021b5e86689763894fb38db36ad9e7a6409b549b218b5d5543` |
| `CHAANDNI-INTEGRATION-RUNBOOK.md` | 6205 | `e5ddd83c4deeff8e7c09470921a56ec54ff809235ef87f34cb1320dd4586f929` |
| `INTEGRATION-HANDOFF-PACK.md` | 6786 | `e4d3757c09dea2d2fd724e29a961e3a1d75bd2fc5a54aad2963c904336ea8fbb` |
| `CONFLICT-FLAG-TEMPLATE.md` | 3342 | `d82c97395facde86e5695189253feef910c2e7d3bb6e0dd5c9b82c4830304ba9` |
| `INTEGRATION-SIGNOFF-TEMPLATE.md` | 3734 | `5698d1aaa2777951455cc8a211ef9d89bfb7a723e37123508ec74d84679eef58` |
| `COPY-STYLE-GUIDE.md` | 6139 | `25fcfff27c4a509533d58d7926cb2a5fa9de339d5f342bcdebc4c8eb45d57649` |
| `GLOSSARY-FINAL.md` | 5580 | `d35623adb2e48096c9d4cd0341010b5df4d417ab129523d668300ca758027d43` |
| `FORMAT-GUIDE.md` | 5699 | `81ce600f59f01c84844044243080e828372c5c3f4798a5ac4cfded030138cce1` |
| `RUNTIME-PLACEHOLDER-WIRING-SPEC.md` | 7400 | `083c2f2b606920ab56dc3d90ec47d6a770464219090f01702c78119a93a59632` |
| `KEY-NAMING-CONVENTION-GUIDE.md` | 5661 | `a95bb29744b70b7e66d497d886698deaf161fa0afdd92f949544b205d0fb3777` |
| `USER-JOURNEY-COPY-MAP.md` | 5760 | `c136af2a72c4401b4026b352ad81f7991c1e0f3287ef34efc2d829d57a4ea08e` |
| `RELEASE-DAY-UNIFICATION-REGISTER.md` | 7941 | `c0dd372447fcd073f12afd3975cabc4b38fb87771ecb67540f2fd9ae00c3de68` |
| `EMAIL-COPY-RELEASE-READINESS.md` | 3806 | `33fe00658450456333b0303a07f5c88bef303ba3b43f509675d0e3e4b2bf7002` |
| `decision-checklist/DECISION-SUMMARY-FOR-JAN.md` | 4289 | `12c736c0c1cc449b2bab9c9c36c62a1be4a96c3b24b18e59822c0ae7bb639e59` |
| `decision-checklist/DECISION-IMPACT-TRACKER.md` | 6836 | `a1c514cc5ae434c2e3e04627558e345915207c7bcc68d80b6bbef94666834f67` |
| `flags-resolution/PRICING-HOLD.md` | 2023 | `b61b276c363e0f86efe202a36ce05732a255a3243eb6088e1d4518a0d4e5f6ab` |

## Rules

- **Mismatch = flag, never fix.** Report filename, expected hash/size, actual hash/size. Wait for Lead; do not merge from a mismatched file.
- **Manifest covers current files only.** Superseded final/revised/v2–v7 sets are deliberately absent: if a file you received is not listed here, it is not part of the current bundle.
- **Any later bundle change reissues this manifest.** Hashes of edited files (for example README/summary after a bundle note) change; always verify against the newest manifest, and treat an older manifest as superseded.
- **Hashes prove identity, not approval.** They confirm the exact bytes; merge decisions still follow the runbook, QA checklist, and Lead decisions.

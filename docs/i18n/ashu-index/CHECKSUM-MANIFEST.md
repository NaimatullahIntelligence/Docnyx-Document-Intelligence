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
| `integration-bundle/README.md` | 17050 | `38fe756b0a7ac345c93b58d57bb76a0ed1022b8d0b30fe35734b59fa2ef605a4` |
| `integration-bundle/FINAL-SUMMARY.md` | 11270 | `65ee1668e6ede15c96543764031059904f770513c9bf764e082f6c4760e32a5b` |
| `integration-bundle/QA-CHECKLIST.md` | 7139 | `dee1cac6392d72dedaeff8f6597aee62d1ad443462eb88abd38b6963339975fe` |
| `duplicate-mapping/CANONICAL-MAPPING-FINAL.md` | 16531 | `547899b097ad147d06f79f3c459f360f32af42a8ef1e1c53f1884545cecb7458` |
| `duplicate-mapping/CANONICAL-MAPPING-FINAL.json` | 9105 | `12b0c7c3d2d5bb021b5e86689763894fb38db36ad9e7a6409b549b218b5d5543` |
| `CHAANDNI-INTEGRATION-RUNBOOK.md` | 6205 | `e5ddd83c4deeff8e7c09470921a56ec54ff809235ef87f34cb1320dd4586f929` |
| `INTEGRATION-HANDOFF-PACK.md` | 6786 | `e4d3757c09dea2d2fd724e29a961e3a1d75bd2fc5a54aad2963c904336ea8fbb` |
| `CONFLICT-FLAG-TEMPLATE.md` | 3342 | `d82c97395facde86e5695189253feef910c2e7d3bb6e0dd5c9b82c4830304ba9` |
| `INTEGRATION-SIGNOFF-TEMPLATE.md` | 3734 | `20997e7aaab73e03a57e158abb7ab8cff66e17428edb8170ede29b836819d732` |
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
| `terminology-audit/TERMINOLOGY-AUDIT.md` | 6167 | `d292949e39b18a6d013efb4990b12f638b56699c5bb7f640ecfde6a671044cc0` |
| `aria-audit/ARIA-AUDIT.md` | 5842 | `f5143ac564e8ee18e155044ddfc8cf6f38623814bbb777127b6dcd6e1100604a` |
| `punctuation-audit/PUNCTUATION-AUDIT.md` | 2237 | `6430d5619ab8f8137f394d15826f8f1847ce0aa30313603497c3842a4f214e61` |
| `arabic-tone-audit/ARABIC-TONE-AUDIT.md` | 4698 | `0ff44534ade1102e51917649f0d459fc0f81f8d6effcb845467135cc91bf7f5b` |
| `english-tone-audit/ENGLISH-TONE-AUDIT.md` | 2262 | `9ca4c671be6a4d8ec972f0a441ab97895e463bd7acaf89024de0400c1dca2889` |
| `length-audit/LENGTH-AUDIT.md` | 3257 | `ac7f61bcf519dfb103602460e63aaa012f628786fb697b499c76be7f2d082efa` |
| `bidi-audit/BIDI-AUDIT.md` | 4696 | `2c9d0184e007b2328b39a3aa20b439c45a3dee25b95f5118e341b042d71a3cd2` |
| `tone-audit/PLACEHOLDER-TONE-AUDIT.md` | 5724 | `09134a078f9280ef0881033fa6373e7cfb82b37050323059df3d8f99e8f6410d` |
| `tone-audit/DRAFT-TONE-AUDIT.md` | 5362 | `5c81c7fcb82bea1ec6c1985c852e446f7e1fa2750891353f326afb65923407f0` |
| `integration-v2/CHANGELOG-V2.md` | 5588 | `1a3f888b0f57eaa4221b12cc9876bd76bb03d77716c789adad5d3aea371bec4e` |
| `integration-v3/CHANGELOG-V3.md` | 1816 | `4ef67c0bf273286d47120e4d2510bab954560fe809a049897a78c4f84fe48a5e` |
| `integration-v4/CHANGELOG-V4.md` | 1630 | `1fabd2ddcbdfc58cdff049a98b38fef96ea9f5a1f5cd7fc2617cf3d6f782f967` |
| `integration-v5/CHANGELOG-V5.md` | 660 | `51df7a7db1febaa1c5c8f15c85826cff656c4291bb556b50187abf9f9c7a8f5a` |
| `integration-v6/CHANGELOG-V6.md` | 3676 | `442c395c3ef599269571bc0378b5002903e529a5d44d43db78a651eb9f41c71b` |
| `integration-v7/CHANGELOG-V7.md` | 659 | `185c08d2cfdedef465b1a3cd4373cbd47cc624ecb9e8baffd64cf2f290a99092` |
| `lead-flags/LEAD-FLAGS-PROPOSALS.md` | 5920 | `29425b96a005d18a6d30bc8c23d6c50d2762a6d73491f462793337305ec53ebf` |
| `reconcile-handoff/HANDOFF.md` | 2073 | `5aab52170c068796cbfb5f1c7bc2076d3d819d8b1544d04eaa0cf6aa9977fda2` |
| `reconcile-handoff/EXCLUSIONS.md` | 50037 | `4ef6391f67dd781ede5c190a2eea3f806743b3396fc859009a28a3c208837f8c` |
| `reconcile-handoff/CONFLICTS.md` | 21391 | `18014b63059a9b1932616cd13e3c618c4c27903ca322864a7e010b5a3b315335` |
| `duplicate-mapping/DUPLICATE-MAPPING.md` | 25002 | `f0b02e27a6cb9edd1460280363eb4cffd4af9ccbd78313ad2c059ad31dcc7c7c` |
| `duplicate-mapping/canonical-mapping.json` | 9227 | `2fe62e5ead0f17e589277027d19dabfd07b6267701d1bdf058234e6ccafcf563` |
| `duplicate-mapping/CANONICAL-DECISION-PROPOSALS.md` | 21018 | `7c4d83c2590640d06b5b708747dff047e31041e89c601a7b2b3c5ee6fa610102` |
| `decision-checklist/DECISION-CHECKLIST.md` | 16887 | `cb6933a85d7e7ba8a86ae797a3974513252cf59e962ba93786859bb607829305` |
| `decision-checklist/PLACEHOLDER-RELEASE-SEQUENCING.md` | 5486 | `75bd11601221f0948039c98887cdb0334ef64b528b95ecde30c0aa3f01fbc6f8` |
| `decision-checklist/WAVE1-DECISION-BRIEF.md` | 3757 | `8f09334d7285a58bb43593ce2b28f8a45a329436b31176bc5990038af5925608` |
| `decision-checklist/WAVE2-DECISION-BRIEF.md` | 6404 | `fecf619e85b7ef41a5555efb8410b2ad128104122b8d9d3852c44b1f0576dcde` |
| `decision-checklist/WAVE3-DECISION-BRIEF.md` | 6512 | `272bca1c91012b2999dcdc2fc5535705f09a1cb4d21ded6ad51676d874187112` |
| `decision-checklist/WAVE4-PRIVACY-GATE-BRIEF.md` | 6023 | `f2b1dfcf86650fecc59ae26ebb27de59a76280ecc6b367ace8e07a4baaa76086` |
| `decision-checklist/WAVE5-PRICING-GATE-BRIEF.md` | 7054 | `dec14a7fa8c02749e514ff44e60f4cafccfa4a51ad524d0800d69444a0f39169` |
| `decision-checklist/DRAFT-GROUPS-DECISION-BRIEF.md` | 6058 | `0940a8ef88e01ce849fd59a8210fd4447463393d799689ba6516a6b736774ce6` |
| `aria-audit/STAGE5R-DRAFT-ARIA-READINESS.md` | 4920 | `03160bf13928d65a84ab6bb06c5c29c9656aefdddac015fd11b6a02b670e4c53` |
| `BUNDLE-COMPLETENESS-CROSSCHECK.md` | 3936 | `9d63f55674101c916d541a337571dc2b741612e1bdd28e67237281b5d3067f8d` |
| `STALE-REFERENCE-SWEEP.md` | 3067 | `3fc962d84e89b939b9c6919efc594f6c3b45b4b7c678a305046cacb9f13872b3` |
| `flags-resolution/FLAGS-RESOLUTION.md` | 4837 | `bfea4a51ccc9517d3445fd0687b2756dd9fc1c9b93e27fed5b691d42642eeb92` |
| `INTERNAL-REFERENCE-INTEGRITY-CHECK.md` | 2274 | `6cf5b176b7756d80e6c8f84c5f385749fba2e64cbc2012f790556ba6ea44c6bf` |
| `CHAANDNI-START-HERE.md` | 3153 | `9a1b994fd5c45c1ccb4358d2f0d250526944747f48579ad7b668e96523d81422` |

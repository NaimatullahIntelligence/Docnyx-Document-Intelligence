# Final-only reconcile handoff — DOCNYX — Documents Intelligence (Documents OS)

> **Historical record — superseded by integration v8 (879 keys), the only merge set. Do not merge from this handoff.**

Prepared for Chaandni integration. Nothing published. Film paused.

## Contents

- `en.final.json` — 897 final English strings, repo-ready key/value form
- `ar.final.json` — 897 final Arabic strings, same keys, same order
- `EXCLUSIONS.md` — all 267 placeholder and 1340 draft keys excluded from this handoff
- `CONFLICTS.md` — duplicate/conflicting keys flagged, nothing silently overwritten

## Counts

- Master index: 2504 keys (897 final, 267 placeholder, 1340 draft)
- This handoff: 897 keys only
- Excluded: 1607 keys (267 placeholder + 1340 draft)

## Verification done

- EN and AR final files have identical key sets (897/897), no mismatch
- No final string contains a `{placeholder}`
- No duplicate keys in the master index (builder asserts; verified 2504 unique)
- Exact name lock preserved: **DOCNYX — Documents Intelligence (Documents OS)**, no full stop; Arabic name ذكاء المستندات (نظام تشغيل المستندات) in `product_definition.definition`
- Approved copy locks preserved: definition/access-after-approval as approved, no new pricing/privacy/launch claim added in this handoff

## Integration notes for Chaandni

1. Merge only `en.final.json` / `ar.final.json`. Do not merge anything in `EXCLUSIONS.md`.
2. Read `CONFLICTS.md` section A first: pricing-surface keys, short-name/tagline keys, asymmetric SEO/system titles, and the dashboard Arabic term need a Lead decision before or during merge.
3. Exact-duplicate groups (CONFLICTS.md section D) are context keys with identical wording; map to existing repo keys where they already exist rather than duplicating.
4. Billing/checkout final strings keep test-mode/no-real-charge wording; keep them as-is while billing stays in test mode.
5. Repo-side dictionary comparison is Chaandni's at integration; this handoff flags only conflicts detectable on this side.

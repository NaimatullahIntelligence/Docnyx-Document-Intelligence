# Docnyx Stage 4 Report — Preparation, i18n, and UI Wiring

Date: 2026-12-25. Base: `master` @ `aaf1c75` (Stage 2 head). Stage 3
(`37d2869`→`c040ef1`) already pushed by Alexandra (`4e1a5e7` on
origin/master, verified). This report covers Stage 4 preparation chunks
4A–4M, all implemented locally by Chaandni, each patch checked by
Alexandra as Lead. Alexandra pushes; patches apply in the order below.

## Push queue (in order)

| Chunk | Commit | Patch | What it does |
| --- | --- | --- | --- |
| 4A | `afd9245` | `docnyx-stage-4a.patch` | Durable billing store interface + Drizzle implementation behind `BILLING_STORE=db`, per-user subscription lookup, migration-apply checklist (preparation only) |
| 4B | `773d77b` | `docnyx-stage-4b.patch` | Chat-OS bridge: working file + doc type + fields carry into chat, one-shot, no re-upload |
| Copy pack | `f39e452` | `docnyx-copy-pack-i18n.patch` | Ashu copy pack: 30-term glossary, billing/invoice/state copy (63→141 keys) |
| 4C | `c65af5e` | `docnyx-stage-4c.patch` | Deployment readiness: static Dockerfile audit, env checklist, billing vars in `.env.example`, `billingMode` in `/api/health` |
| 4D | `615e415` | `docnyx-ashu-packs-i18n.patch` | Ashu onboarding/FAQ/email, accessibility, SEO meta, notifications packs (141→292 keys) |
| 4E | `30ffa8a` | `docnyx-stage-4e.patch` | 251-key master index reconcile, system strings (292→313 keys) |
| 4F | `c73bc26` | `docnyx-format-guide.patch` | Format guide helpers (Western digits, Intl only, bidi isolation) + CLDR document plurals (313→319 keys) |
| 4G | `c8f2019` | `docnyx-i18n-343.patch` | 312 CV + 343 landing indexes (319→395 keys) |
| 4H | `0accfb0` | `docnyx-i18n-372.patch` | 372 pricing index (395→418 keys) |
| 4I | `9efc907` | `docnyx-i18n-396.patch` | 396 guides index (418→436 keys) |
| 4J | `eb6844d` | `docnyx-i18n-426.patch` | 426 workspace index (436→458 keys) |
| 4K | `3107601` | `docnyx-stage-4k.patch` | Billing + pricing pages wired to dictionary keys |
| 4L | `5ca4d35` | `docnyx-i18n-458.patch` | 458 auth index (458→483 keys) |
| 4M | `406d409` | `docnyx-stage-4m.patch` | Auth, workspace/library, guides UI wired to dictionary keys |
| 4N | this report | `docnyx-stage-4n.patch` | Stage 4 final verification + this report |

Notes:

- Dictionary keys keep the existing camelCase pattern (Lead decision);
  master indexes use snake_case as inventory only.
- One known wording difference: indexes combine the receipt body and
  test-mode notice in one string; the dictionary keeps two keys
  (`email.receipt.body` + `email.receipt.testModeNotice`). Content is
  complete both ways; do not duplicate.
- The duplicate local 3A commit `9e0e8e2` from another chat must not be
  pushed (locked 2026-12-25).

## Verified

- Every chunk: typecheck clean, full smoke suite
  (billing/guides/os/i18n/cv/marks) passing, `next build` succeeded.
- i18n: 483 keys in English and Arabic, identical key sets, Arabic
  values checked by smoke with an explicit allowlist for
  placeholder-only values.
- Billing: off/unconfigured never blocks; test-mode Free blocks with
  `429 plan_limit_exceeded`; `BILLING_MODE=live` behaves as off
  (smoke-locked); live keys refused in test mode; webhook signatures
  HMAC-verified and idempotent.
- Final verification re-run for this report: typecheck, full smokes,
  `next build` — all green (see commit evidence).

## Not run / not verified

- `docker build` (no Docker CLI on the verification machine; ARM64
  included) — static audit + standalone build proof only.
- Browser/visual checks, including Arabic/RTL screenshots.
- Authenticated round-trips and live HTTP smokes against a running
  server.
- Phase 0 Arabic OCR benchmark (only on Naimat's go-ahead).
- Production migration application (migrations `0003`–`0005` generated
  only; apply via `migration-apply-checklist.md` on explicit go-ahead).
- Durable store with real authenticated user IDs before
  `BILLING_STORE=db` (FK note in the checklist).

## Awaiting Naimat's decisions

- Plan names and prices (placeholders kept: `{plan}`, `{price}`).
- Payment provider and currency.
- Which Neon project is production (Frankfurt `docnyx-prod` vs claimed
  US East project; do not split data).
- Billing UI visual verdict.
- Stage 4 activation itself: deployment, domain, publishing,
  monetisation — last, only on his decision.

## Locks in force

- Oracle entirely excluded: no work, no retry, no scheduling.
- Zero budget / free tiers only until Docnyx earns.
- Billing test-mode and inert; no live keys, no live charges, no paid
  accounts; live billing not reachable by env alone.
- No production database migration applied.
- Draft copy stays unpublished until its gate (OCR FAQ, policy
  sections, "Most popular" badge, maintenance strings).
- Film THE SEVEN THRONES OF ASH paused by order; no new generation
  until Naimat says otherwise.

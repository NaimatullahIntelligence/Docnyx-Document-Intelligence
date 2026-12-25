# Stage 3 report — payment system code (test-mode, inert)

Date: 2026-12-25. Base: `master` @ `aaf1c75`. Built locally in five chunks
(3A–3E); GitHub push pending Jan's sign-in. Oracle excluded throughout.
No live charges, no production migration.

## What shipped

- **3A Entitlements model** — `src/lib/billing/plans.ts` (free/career/pro
  single source of truth, placeholder test prices, Free limits no stricter
  than Stage 1C), `entitlements.ts` (default Free when unconfigured, pure
  and deterministic, unknown plan falls back to Free), `subscriptions` +
  `usage_counters` schema with generated migration `0003` (not applied).
- **3B Enforcement + metering** — pure limit decisions with a clear
  `429 plan_limit_exceeded` error shape, in-process usage counters wired
  into the convert / OS / OCR choke points. Unconfigured billing never
  blocks; behavior is exactly as before billing existed.
- **3C Checkout + webhooks (test only)** — provider-agnostic checkout
  adapter with a hard guard refusing live keys in test mode; HMAC-SHA256
  webhook signature verification (constant-time), idempotent event store,
  subscription state transitions feeding entitlements; `billing_events`
  schema + migration `0004` (not applied).
- **3D Billing UI + invoices** — `/settings/billing` page (current plan,
  usage vs limits, plans, invoices), upgrade/downgrade/cancel through the
  test adapter, invoices model with deterministic HTML render, `invoices`
  schema + migration `0005` (not applied), 10 billing strings in English
  and Arabic (i18n dictionary now 63 keys per language).
- **3E Verification + re-audit** — this report; live-mode reachability
  audit (below).

## What actually ran (evidence)

- Typecheck `tsc --noEmit`: clean.
- Smoke suite, all pass: `smoke:billing` (plans, inert default, enforcement
  block/pass, live-key guard, webhook signature + idempotency replay,
  invoice render fixture), `smoke:guides`, `smoke:os`, `smoke:i18n`
  (63 EN + 63 AR keys), `smoke:cv`, `smoke:marks`.
- `next build`: succeeded, including `/api/billing/checkout`,
  `/api/billing/webhook`, `/settings/billing`.

## Live-mode reachability audit

- No live provider keys anywhere in the code; the only `sk_live`/`rk_live`
  mentions are the guard regex that refuses them in test mode.
- Checkout exists only as a deterministic test adapter; live checkout is
  refused outright.
- `BILLING_MODE=live` deliberately behaves as **off** in Stage 3: live
  billing is not reachable by env alone. It requires Jan's explicit
  Stage 4 decision plus a real provider adapter.

## Honest limits / not run

- Migrations `0003`–`0005` are generated, **not applied** to any database.
- Usage counters and the webhook event store are in-process; the durable
  tables exist in schema but are not wired yet.
- Routes meter an anonymous bucket; per-user subscription lookup from the
  database is not wired (no authenticated billing round-trip run).
- Billing page visual verdict is Jan's; no browser/visual check run.
- Plan names/prices are placeholders; payment provider undecided.
- No real provider, no real checkout, no invoice PDF export yet.

## Remaining gaps before Stage 4

1. Jan's decisions: plan names/prices, payment provider, production Neon
   project.
2. Apply migrations to the chosen database; wire durable usage counters,
   subscription lookup, and invoice persistence.
3. Real provider adapter behind the existing checkout interface, live-key
   handling, and the Stage 4 activation decision.
4. Chat-OS bridge and full i18n/Arabic URLs (carried from Stage 2).
5. Browser/visual check, authenticated round-trips, Phase 0 OCR benchmark,
   real deployment (Stage 4, last).

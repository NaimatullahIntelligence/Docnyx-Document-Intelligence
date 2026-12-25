# Billing & entitlements (Stage 3A)

Status: **model only, inert.** No provider is wired, no charges exist, and
nothing enforces limits yet. Activation is Stage 4; billing runs test-mode
behind env flags until then.

## What exists

- `src/lib/billing/plans.ts` — single source of truth for plans
  (`free` / `career` / `pro`) and per-plan limits (conversions, OCR pages,
  OS actions, CV versions, storage, AI-spend ceiling). Prices are
  placeholders until Jan finalizes plan names and pricing. Free limits are no
  stricter than the Stage 1C processing budgets.
- `src/lib/billing/entitlements.ts` — pure, deterministic
  `resolveEntitlements(subscription, { billingMode, now })`.
  - `BILLING_MODE` unset/off → always Free (today's behavior, unchanged).
  - No subscription → Free. Unknown plan → Free. Billing can never
    accidentally grant a paid plan.
  - Active/trialing entitle; past-due/cancelled keep access only inside the
    paid period.
- `src/lib/schema/billing.ts` — `subscriptions` and `usage_counters` tables
  with a generated migration. **Not applied to production in 3A.**
- `scripts/billing-smoke.ts` (`smoke:billing`) — plan lookup, ordering,
  inert default, test-mode entitlement, period rules, determinism.

## What 3B will enforce

Limit checks at the existing Stage 1C choke points (weighted queue, OCR
budgets, OS actions, CV saves), usage metering into `usage_counters`, and
clear limit messaging. Unconfigured billing must keep behaving exactly as
today, proven by smoke tests.

## Locks

- No live keys, no live charges, no paid accounts until Stage 4.
- No provider calls in 3A; checkout adapter + webhooks are 3C, test-mode only
  with a hard guard against live keys while `BILLING_MODE=test`.
- Oracle excluded from this work entirely.

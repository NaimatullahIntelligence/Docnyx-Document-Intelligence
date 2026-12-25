# Billing test-mode end-to-end audit (Stage 7B)

Scope: checkout confirm, webhook HMAC + replay/idempotency,
invoice generation, downgrade/cancel, plan-limit enforcement,
live-keys guard. Everything test-mode; no live charge, no
provider promise, no production migration.

Already covered before 7B (evidence: `scripts/billing-smoke.ts`):

- Plan definitions, ordered limits, unknown plan falls back to
  Free; `BILLING_MODE=live` behaves as off (live unreachable by
  env alone).
- Entitlements: active/trialing entitle, incomplete does not,
  cancelled keeps access only inside the paid period,
  deterministic resolution.
- Enforcement: billing off never blocks; test Free blocks with
  `plan_limit_exceeded`/429 naming the plan; Pro passes.
- Checkout: `sk_live_` refused in test mode, checkout disabled
  while off, deterministic `cs_test_` session, no charge.
- Webhooks: HMAC-SHA256 verify, tampered/bad signature
  rejected, replay is a duplicate no-op, payment-failed moves
  to past_due, subscription-deleted past period drops to Free.
- Invoices: fixture total, money formatting, deterministic
  HTML with TEST MODE badge.
- Store: per-user lookup, usage counters, durable event
  idempotency, unknown row status maps to incomplete.

Gaps found and closed in 7B (new smoke checks):

- Restricted live keys (`rk_live_`) refused in test mode.
- Free-plan checkout refused by the adapter.
- End-to-end flow: checkout Pro, downgrade to Career, cancel
  inside the paid period keeps Career until period end.
- Past-due after the paid period drops to Free.
- Enforcement verified for OCR pages and OS actions, not only
  conversions.
- Open (unpaid) invoice renders status plus TEST MODE badge.

Still not run / gated: live HTTP against a running server,
authenticated billing round-trips, real provider adapter,
production migration application, plan names/prices and
provider choice (Naimat's decisions). Billing stays test-mode
and inert until Stage 4 activation.

## Webhook HTTP verification (2026-12-26)

Verified over real HTTP, test-mode only, dummy local
secret (no real secret, no live key): billing disabled
(default) answers 403 `billing_disabled`. With
`BILLING_MODE=test` + dummy `BILLING_WEBHOOK_SECRET`:
missing signature 400 `invalid_signature`; wrong
signature 400; valid HMAC-SHA256 test event
(`checkout.session.completed`) 200 `applied:true`;
replaying the same event ID 200 `duplicate:true,
applied:false` (idempotent, never re-applies); signed
malformed JSON 400 `invalid_payload`; signed malformed
event 400 `malformed_event`. Locked in
`scripts/http-smoke.ts`: the disabled-403 check runs by
default; the signature suite runs behind
`DOCNYX_BILLING_TEST=1` against a test-mode server.

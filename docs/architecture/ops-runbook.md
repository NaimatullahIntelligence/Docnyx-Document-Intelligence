# Docnyx Ops Runbook (Stage 4W)

Every step below is **gated on Naimat's explicit decision**. Nothing in
this runbook has been executed. Locks in force: Oracle excluded, zero
budget/free tiers only, billing test-mode inert, no live charges, no
production migration until approved.

## 0. Decisions required first

1. Production Neon project (Frankfurt `docnyx-prod` vs claimed US East;
   never split data across both).
2. Plan names, prices, currency.
3. Payment provider.
4. Billing UI visual verdict.
5. Stage 4 activation go-ahead (deployment, domain, publishing,
   monetisation — last).

## 1. Deployment (gated)

1. Build the Docker image on a Docker machine (ARM64 if the target is
   ARM); `docker build` has not been run yet — static audit only
   (`deployment-readiness.md`).
2. Set env from `.env.example`: required vars first, billing vars stay
   at test-mode defaults (`BILLING_MODE` unset/off).
3. Put Caddy in front for HTTPS; add HSTS at Caddy, not in Next.
4. Smoke the live URL: `/api/health` (db up, billingMode off),
   home/pricing/guides render, Arabic RTL switch, one conversion.
5. Rollback: keep the previous image tagged; redeploy it and confirm
   `/api/health` before investigating.

## 2. Migration apply (gated)

Follow `migration-apply-checklist.md` exactly. Migrations `0003`–`0005`
are generated only. Durable metering needs real authenticated user IDs
(`usage_counters.user_id` FK); the anonymous bucket exists only in the
in-process store. Apply to a staging database first, verify, then
production in a quiet window. Rollback: restore from the pre-apply
snapshot; do not hand-edit applied migrations.

## 3. Billing activation (gated, last)

1. Provider adapter must be implemented and reviewed; the current
   adapter is test-mode only and refuses live keys.
2. `BILLING_MODE=live` deliberately behaves as off today — activation
   requires a code change approved by Naimat, not an env flip.
3. Set `BILLING_STORE=db` only after migrations are applied and
   per-user lookup is verified with real accounts.
4. Test-mode end-to-end first: checkout, webhook signature,
   idempotency, invoice render, plan-limit 429 shape.
5. Rollback: unset `BILLING_MODE` (billing off never blocks anyone)
   and keep the durable store read-only until reviewed.

## 4. Incident basics

- Billing misbehaving: unset `BILLING_MODE`; free behavior returns.
- Bad deploy: redeploy previous image; check `/api/health`.
- Database down: health reports `db: "down"`; do not apply migrations
  during an incident.
- Never paste connection strings or secrets into chat or issues.

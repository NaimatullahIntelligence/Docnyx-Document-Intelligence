# Database Schema Audit (Stage 5F)

Date: 2026-12-25. No migration was applied or generated in this
chunk; this is a read-only audit.

## Inventory

15 tables across five schema files, 6 migrations (`0000`–`0005`) with
matching snapshots and journal:

- Auth (`auth-schema.ts`): `user`, `session`, `account`,
  `verification`.
- Automation (`automation.ts`): `workflows`, `workflow_runs`,
  `api_keys`, `webhook_endpoints`, `webhook_deliveries`.
- Billing (`billing.ts`): `subscriptions`, `usage_counters`,
  `billing_events`, `invoices` — migrations `0003`–`0005`, generated
  only, **not applied to production**.
- `documents`, `cvs`.

## Findings

- Every user-owned table has a `user_id` index; session/account/
  verification lookups are indexed (`session_userId_idx`,
  `account_userId_idx`, `verification_identifier_idx`).
- Uniqueness where it matters: `api_keys.prefix`,
  `subscriptions` provider subscription, `usage_counters`
  (user, metric, period), `invoices.number`.
- 21 foreign keys; user-owned rows cascade on user deletion
  (13 explicit `onDelete: "cascade"`), so account deletion does not
  orphan billing/automation data.
- Billing tables keep money as integer cents and period keys as text;
  `cancel_at_period_end` is integer 0/1 by design.
- Known constraint: `usage_counters.user_id` references `user.id`,
  so durable metering needs real authenticated IDs — the anonymous
  bucket exists only in the in-process store (migration checklist).

## Risks / decisions

- Which Neon project is production is still the owner's decision;
  do not split data across both.
- Migration apply order and rollback are in
  `migration-apply-checklist.md` and the ops runbook; staging first.
- No table-size/retention policy yet for `billing_events` and
  `webhook_deliveries`; revisit after real traffic exists.

## Verified

Typecheck, full smokes (i18n 807 keys, contract), and `next build`
re-run green for this chunk.

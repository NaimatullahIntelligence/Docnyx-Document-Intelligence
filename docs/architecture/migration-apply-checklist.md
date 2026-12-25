# Migration-apply checklist (Stage 4A — preparation only)

**No migration is applied by Stage 4A.** This checklist is for the day Jan
decides the production Neon project and explicitly authorizes applying
migrations. Oracle is excluded.

## Pending migrations

- `0003_billing_entitlements.sql` — `subscriptions`, `usage_counters`
- `0004_billing_events.sql` — `billing_events` (event ID = idempotency key)
- `0005_invoices.sql` — `invoices`

## Before applying

1. Jan decides which Neon project is production (Frankfurt `docnyx-prod`
   vs the claimed Ideavo-provisioned project). Do not split data.
2. Confirm `DATABASE_URL` (pooled, runtime) and `DATABASE_URL_UNPOOLED`
   (direct, migrations) point at that project. Never paste either in chat.
3. Take a Neon branch/snapshot of production as the rollback point.
4. Verify the migration SQL by reading it; confirm no destructive
   statements (all three are additive `CREATE TABLE`/`CREATE INDEX`).
5. Note: `usage_counters.user_id` references `user.id`, so durable metering
   subjects must be real user IDs — the anonymous bucket only exists in the
   in-process store. Per-user wiring must pass authenticated user IDs
   before `BILLING_STORE=db` is enabled.

## Applying (only on Jan's explicit go-ahead)

1. Run the Drizzle migration command against the direct connection.
2. Verify tables exist: `subscriptions`, `usage_counters`,
   `billing_events`, `invoices`.
3. Set `BILLING_STORE=db` (billing itself stays test-mode; live mode
   remains unreachable until the Stage 4 activation decision).
4. Smoke: typecheck, full smoke suite, `next build`; then a test-mode
   webhook replay against the durable store (same event twice, one change).
5. Rollback: restore the Neon branch/snapshot; unset `BILLING_STORE`.

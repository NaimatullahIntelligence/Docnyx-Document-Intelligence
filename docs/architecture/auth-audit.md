# Auth Audit (Stage 5E)

Date: 2026-12-25. Better Auth (email/password) on PostgreSQL via
Drizzle; tools work without an account by design.

## Already in place

- Production trusted origins and allowed hosts come only from
  `BETTER_AUTH_URL` + `TRUSTED_ORIGINS`; the permissive `*` fallback
  exists only outside production (preview iframe) or if the required
  URL is missing.
- Cookies: `SameSite=Lax`, `Secure` in production; `None`+`Secure`
  only for the cross-origin dev/preview iframe.
- Email verification required when a mail transport is configured;
  password reset and verification emails go through the mailer.
- Production env validation refuses insecure defaults; short
  `BETTER_AUTH_SECRET` (<32 chars) warns loudly.
- Protected APIs check the session and scope rows by `userId`
  (documents, CV versions, API keys, webhooks, workflows); public
  tool routes are rate-limited instead of account-walled.

## Fixed now

- Session lifetime is explicit config (7 days, daily refresh) instead
  of an implicit library default, so it cannot drift silently on
  upgrade. Behavior unchanged.

## Known gaps (documented, not changed)

- Billing page reads the anonymous usage bucket and resolves Free
  entitlements; per-user billing needs real authenticated IDs wired
  before `BILLING_STORE=db` (see migration checklist). Test-mode only
  today, so no real account data is exposed.
- Authenticated round-trips (sign-up → verify → reset → session)
  have not been run against a live database; they need the deployed
  environment and a configured mail transport.
- Two-factor helpers exist in `src/lib/auth/`; whether 2FA ships is a
  product decision.

## Verified

Typecheck, full smokes (i18n 807 keys, contract), and `next build`
re-run green for this chunk.

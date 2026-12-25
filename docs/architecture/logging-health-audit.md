# Logging + Health Audit (Stage 5C)

Date: 2026-12-25.

## Fixed now

- `/api/health` returned the raw database error message to
  unauthenticated callers, which can leak hostnames/connection
  details. It now returns a generic "Database unavailable." and logs
  the detail server-side. Shape, status codes (200/503),
  `billingMode` and `cache-control: no-store` unchanged.

## Findings

- Only 10 `console.*` calls in `src/`; none log keys, secrets,
  tokens or passwords. Client-side ones are Better Auth UI error
  reporting; the error boundary logs the caught error.
- The mailer logs full message text (including action links) when no
  email transport is configured. That is the documented development
  fallback in `.env.example`, but production must configure Resend or
  the webhook so reset/verification links never reach server logs —
  already a deployment checklist item, repeated here.
- No structured logger or error-reporting service is wired; adding
  one is a deployment-stage decision (free-tier constraint).
- `/api/status` remains informational; `/api/health` is the readiness
  probe with a real `select 1` database check.

## Verified

Typecheck, full smokes (i18n 807 keys, contract), and `next build`
re-run green for this chunk.

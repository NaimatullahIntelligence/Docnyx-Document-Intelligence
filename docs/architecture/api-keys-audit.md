# API keys / v1 audit (Stage 7Y)

Keys `dnyx_…` 24 random bytes; only SHA-256 hash stored
(`hashApiKey`), prefix shown for identification, raw key
shown once at creation, never logged/recoverable.
Authenticate: bearer lookup by hash, revokedAt excluded,
timingSafeEqual compare. Create/revoke session-gated
`/api/api-keys`. v1 convert: rate limit processingRule,
401 `{ok:false,error}` without owner.

Gap closed: v1 convert had rate limit but no plan
enforcement — now `enforcePlanLimit("conversions", 1,
{userId: owner.userId})`, PlanLimitError → 429
plan_limit_exceeded shape like main convert. Billing off
never blocks (3B).

Contract smoke locks hashed storage, revoke, 401, v1
rate + plan limits.

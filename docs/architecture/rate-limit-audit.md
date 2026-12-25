# Rate limiting audit (Stage 7V)

`src/lib/server/rate-limit.ts`: in-process per-IP buckets
(single-VM design), processing rule 60/min default
(`RATE_LIMIT_MAX`), AI rule 12/min (`RATE_LIMIT_AI_MAX`),
window `RATE_LIMIT_WINDOW_SECONDS`, proxy headers only
with `TRUST_PROXY`, 429 `{ok:false,error}` shape. Plan
limits separate (3B, 429 `plan_limit_exceeded`).

Limited (enforceRateLimit): convert, chat, batch, OCR,
intelligence, OS, generate, spreadsheets, all CV routes
(ai/analyze/export/interview/match/outreach/pack/parse/
rewrite), documents create, duplicate, v1 convert,
workflow run. Not limited by design: health/status
(cheap), auth (Better Auth own protections), billing
checkout/webhook (test-mode inert, webhook HMAC),
api-keys/versions/webhooks/workflows CRUD (session-gated,
cheap), document detail GET/PATCH (session + userId).

Contract smoke (7V): expensive route list all contain
enforceRateLimit.

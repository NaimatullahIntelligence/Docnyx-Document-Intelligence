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

## HTTP verification (2026-12-26)

Verified over real HTTP against a local production server
started with `RATE_LIMIT_MAX=3 RATE_LIMIT_WINDOW_SECONDS=5`
(dummy env, TRUST_PROXY off): requests 1–3 answered 400
(malformed body, under limit), 4–5 answered **429**
`{ok:false,error:"Too many requests..."}` with
`Retry-After: 5` and `x-ratelimit-limit: 3`. A spoofed
`X-Forwarded-For: 1.2.3.4` still got 429 — proxy headers
are ignored unless TRUST_PROXY is explicitly on, so the
limit cannot be bypassed by header spoofing. After the
5-second window the next request answered 400 again
(recovery). Locked in `scripts/http-smoke.ts` behind
`DOCNYX_RATE_LIMIT_TEST=1` so the default smoke stays
non-flaky; run it against a fresh server started with
`RATE_LIMIT_MAX=10 RATE_LIMIT_WINDOW_SECONDS=5` (10 keeps
the smoke's own convert checks under the limit; the
rate-limit section itself uses the separate batch bucket).

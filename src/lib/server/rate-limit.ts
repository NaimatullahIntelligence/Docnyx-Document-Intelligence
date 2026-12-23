/**
 * Rate limiting and AI quotas for a single-VM deployment.
 *
 * The limits are held in process memory. That is deliberate: production runs as
 * one Node process on one VM behind a reverse proxy, so a per-process counter is
 * enough to stop a public URL from generating an uncontrolled bill. If the app
 * is ever scaled to several instances, replace the store with a shared one
 * (Redis or Postgres) — the call sites do not need to change.
 *
 * Identity is the client IP taken from the proxy headers. Authenticated user
 * limits would need the session lookup; IP limits are the fallback that also
 * covers anonymous requests, which are the ones that can run up a bill.
 */

export type RateLimitRule = {
  /** Separate counters per bucket, so one route cannot exhaust another. */
  bucket: string;
  /** Requests allowed per window. */
  limit: number;
  windowMs: number;
};

type Entry = { count: number; resetAt: number };

const buckets = new Map<string, Entry>();
const MAX_ENTRIES = 10_000;

const AI_BUDGET_KEY = "ai";

function envInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) return fallback;
  return Math.floor(value);
}

export function rateLimitWindowMs(): number {
  return envInt("RATE_LIMIT_WINDOW_SECONDS", 60) * 1000;
}

/** General processing budget per IP per window. */
export function processingRule(bucket: string): RateLimitRule {
  return {
    bucket,
    limit: envInt("RATE_LIMIT_MAX", 60),
    windowMs: rateLimitWindowMs(),
  };
}

/** AI calls are far more expensive, so they get a tighter per-IP budget. */
export function aiRule(bucket: string): RateLimitRule {
  return {
    bucket,
    limit: envInt("RATE_LIMIT_AI_MAX", 12),
    windowMs: rateLimitWindowMs(),
  };
}

/**
 * Proxy headers are client-controlled unless a trusted reverse proxy sets them.
 * They are only read when TRUST_PROXY is explicitly enabled. Otherwise every
 * caller shares the "unknown" bucket, which still caps total spend but cannot be
 * bypassed by spoofing a header.
 */
export function trustProxyHeaders(): boolean {
  const raw = process.env.TRUST_PROXY?.trim().toLowerCase();
  return raw === "1" || raw === "true" || raw === "yes" || raw === "on";
}

function clientIp(request: Request): string {
  if (!trustProxyHeaders()) return "unknown";
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return (
    request.headers.get("x-real-ip")?.trim() ||
    request.headers.get("cf-connecting-ip")?.trim() ||
    "unknown"
  );
}

function sweep(now: number): void {
  if (buckets.size < MAX_ENTRIES) return;
  for (const [key, entry] of buckets) {
    if (entry.resetAt <= now) buckets.delete(key);
  }
}

export type RateLimitDecision = {
  ok: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
};

/** Check and consume one request. Pure inspection is available via `peekRateLimit`. */
export function checkRateLimit(key: string, rule: RateLimitRule): RateLimitDecision {
  const now = Date.now();
  sweep(now);
  const storageKey = `${rule.bucket}:${key}`;
  let entry = buckets.get(storageKey);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + rule.windowMs };
    buckets.set(storageKey, entry);
  }
  entry.count += 1;
  const remaining = Math.max(0, rule.limit - entry.count);
  return {
    ok: entry.count <= rule.limit,
    limit: rule.limit,
    remaining,
    resetAt: entry.resetAt,
    retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
  };
}

/** Current state without consuming a request (used by the health/status route). */
export function peekRateLimit(key: string, rule: RateLimitRule): RateLimitDecision {
  const now = Date.now();
  const entry = buckets.get(`${rule.bucket}:${key}`);
  if (!entry || entry.resetAt <= now) {
    return {
      ok: true,
      limit: rule.limit,
      remaining: rule.limit,
      resetAt: now + rule.windowMs,
      retryAfterSeconds: 0,
    };
  }
  return {
    ok: entry.count <= rule.limit,
    limit: rule.limit,
    remaining: Math.max(0, rule.limit - entry.count),
    resetAt: entry.resetAt,
    retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
  };
}

function tooMany(decision: RateLimitDecision, message: string): Response {
  return new Response(JSON.stringify({ ok: false, error: message }), {
    status: 429,
    headers: {
      "content-type": "application/json",
      "retry-after": String(decision.retryAfterSeconds),
      "x-ratelimit-limit": String(decision.limit),
      "x-ratelimit-remaining": String(decision.remaining),
      "x-ratelimit-reset": String(Math.ceil(decision.resetAt / 1000)),
    },
  });
}

/**
 * Returns a 429 response when the caller is over budget, otherwise null. Call it
 * before parsing the body so an abusive client is rejected cheaply.
 */
export function enforceRateLimit(request: Request, rule: RateLimitRule): Response | null {
  const decision = checkRateLimit(clientIp(request), rule);
  if (!decision.ok) {
    return tooMany(
      decision,
      `Too many requests. Try again in ${decision.retryAfterSeconds} second(s).`,
    );
  }
  return null;
}

/** Exposed for tests and the status route. */
export function clientIdentity(request: Request): string {
  return clientIp(request);
}

function utcDay(now = Date.now()): string {
  return new Date(now).toISOString().slice(0, 10);
}

type AiBudget = { day: string; used: number };

let aiBudget: AiBudget = { day: utcDay(), used: 0 };

/** Daily AI call ceiling across all clients, so rotating IPs cannot bypass it. */
export function aiDailyBudget(): number {
  return envInt("AI_DAILY_BUDGET", 200);
}

/**
 * Consume one AI call from the shared daily budget. Returns a 429 response when
 * exhausted, otherwise null. Call only when a provider is actually configured.
 */
export function consumeAiBudget(): Response | null {
  const today = utcDay();
  if (aiBudget.day !== today) aiBudget = { day: today, used: 0 };
  const budget = aiDailyBudget();
  if (aiBudget.used >= budget) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: `The daily AI limit of ${budget} calls has been reached. AI features resume tomorrow; deterministic tools still work.`,
      }),
      {
        status: 429,
        headers: {
          "content-type": "application/json",
          "retry-after": String(
            Math.max(1, Math.ceil((Date.parse(`${today}T00:00:00Z`) + 86_400_000 - Date.now()) / 1000)),
          ),
          "x-ai-budget-limit": String(budget),
          "x-ai-budget-remaining": "0",
        },
      },
    );
  }
  aiBudget.used += 1;
  return null;
}

export function aiBudgetRemaining(): number {
  if (aiBudget.day !== utcDay()) return aiDailyBudget();
  return Math.max(0, aiDailyBudget() - aiBudget.used);
}

/** Test hook: clears all counters and the daily AI budget. */
export function resetRateLimitState(): void {
  buckets.clear();
  aiBudget = { day: utcDay(), used: 0 };
}

import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { billingModeFromEnv } from "@/lib/billing/entitlements";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Readiness probe for the container orchestrator and reverse proxy. Unlike
 * /api/status (which is purely informational) this confirms the external
 * database is reachable, so a container with a broken DATABASE_URL is reported
 * unhealthy instead of silently accepting sessions it cannot persist.
 */
export async function GET() {
  const started = Date.now();
  try {
    await db.execute(sql`select 1`);
    return Response.json(
      { ok: true, db: "up", billingMode: billingModeFromEnv(), latencyMs: Date.now() - started },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    // Detail stays in server logs; the probe response must not leak
    // connection strings or hostnames to unauthenticated callers.
    console.error("[health] database check failed", error);
    const message = "Database unavailable.";
    return Response.json(
      { ok: false, db: "down", billingMode: billingModeFromEnv(), error: message },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
}

import { createHmac } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { webhookDeliveries } from "@/lib/schema/automation";

export type WebhookEvent =
  | "workflow.completed"
  | "workflow.failed"
  | "document.processed"
  | "document.failed";

export type WebhookDeliveryResult = {
  id: string;
  status: "delivered" | "failed";
  attempts: number;
  responseCode: number | null;
  error?: string;
};

const MAX_ATTEMPTS = 3;
const TIMEOUT_MS = 10_000;

function sign(secret: string, body: string, timestamp: string): string {
  return createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
}

/**
 * Delivers a signed JSON payload to a webhook URL, retrying transient
 * failures. Every attempt is recorded so the delivery log can show exactly
 * what happened and why.
 */
export async function deliverWebhook(
  userId: string,
  url: string,
  event: WebhookEvent,
  payload: Record<string, unknown>,
  secret: string,
): Promise<WebhookDeliveryResult> {
  const id = crypto.randomUUID();
  const body = JSON.stringify({ event, data: payload });

  let attempts = 0;
  let responseCode: number | null = null;
  let error: string | undefined;

  while (attempts < MAX_ATTEMPTS) {
    attempts += 1;
    const timestamp = String(Math.floor(Date.now() / 1000));

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "DOCNYX-Webhooks/1.0",
          "X-DOCNYX-Event": event,
          "X-DOCNYX-Timestamp": timestamp,
          "X-DOCNYX-Signature": `t=${timestamp},v1=${sign(secret, body, timestamp)}`,
        },
        body,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });

      responseCode = response.status;

      if (response.ok) {
        await recordDelivery({ id, userId, url, event, payload, status: "delivered", attempts, responseCode });
        return { id, status: "delivered", attempts, responseCode };
      }

      error = `Endpoint responded with ${response.status}.`;
      if (response.status < 500) break;
    } catch (caught) {
      error = caught instanceof Error ? caught.message : "The request failed.";
    }
  }

  await recordDelivery({
    id,
    userId,
    url,
    event,
    payload,
    status: "failed",
    attempts,
    responseCode,
    error,
  });

  return { id, status: "failed", attempts, responseCode, error };
}

async function recordDelivery(entry: {
  id: string;
  userId: string;
  url: string;
  event: string;
  payload: Record<string, unknown>;
  status: string;
  attempts: number;
  responseCode: number | null;
  error?: string;
}) {
  await db.insert(webhookDeliveries).values({
    id: entry.id,
    userId: entry.userId,
    url: entry.url,
    event: entry.event,
    payload: entry.payload,
    status: entry.status,
    attempts: entry.attempts,
    responseCode: entry.responseCode,
    error: entry.error ?? null,
  });
}

export async function listDeliveries(userId: string, limit = 50) {
  const { desc } = await import("drizzle-orm");
  return db
    .select()
    .from(webhookDeliveries)
    .where(eq(webhookDeliveries.userId, userId))
    .orderBy(desc(webhookDeliveries.createdAt))
    .limit(limit);
}

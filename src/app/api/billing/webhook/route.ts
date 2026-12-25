import { jsonResponse } from "@/lib/server/files";
import { billingModeFromEnv } from "@/lib/billing/entitlements";
import {
  BillingEventStore,
  verifyBillingSignature,
  type BillingEvent,
} from "@/lib/billing/webhooks";
import { getBillingStore } from "@/lib/server/billing-store";

export const runtime = "nodejs";

/**
 * Billing webhook receiver (Stage 3C).
 * Verifies the HMAC signature, then applies the event idempotently.
 * Disabled while BILLING_MODE is off.
 */
const store = new BillingEventStore();

export async function POST(request: Request) {
  if (billingModeFromEnv() === "off") {
    return jsonResponse(
      { ok: false, error: "Billing is not enabled.", code: "billing_disabled" },
      403,
    );
  }
  const payload = await request.text();
  const signature = request.headers.get("x-docnyx-signature");
  if (
    !verifyBillingSignature(payload, signature, process.env.BILLING_WEBHOOK_SECRET)
  ) {
    return jsonResponse(
      { ok: false, error: "Invalid signature.", code: "invalid_signature" },
      400,
    );
  }
  let event: BillingEvent;
  try {
    event = JSON.parse(payload) as BillingEvent;
  } catch {
    return jsonResponse({ ok: false, error: "Invalid event payload.", code: "invalid_payload" }, 400);
  }
  if (!event.id || !event.type || !event.data) {
    return jsonResponse({ ok: false, error: "Malformed billing event.", code: "malformed_event" }, 400);
  }
  // Durable idempotency first: a replayed event ID never re-applies.
  const billingStore = getBillingStore();
  const isNew = await billingStore.recordEvent(event);
  if (!isNew) {
    return jsonResponse({ ok: true, applied: false, duplicate: true });
  }
  const result = store.apply(event);
  if (result.applied && result.subscription && event.data.userId) {
    await billingStore.upsertSubscription(event.data.userId, result.subscription);
  }
  return jsonResponse({
    ok: true,
    applied: result.applied,
    duplicate: result.duplicate,
  });
}

/**
 * Billing webhooks (Stage 3C): signature verification, idempotency, and
 * subscription state transitions.
 *
 * Signature scheme: HMAC-SHA256 hex of the raw body, header
 * `x-docnyx-signature: sha256=<hex>`, compared in constant time.
 * Events are applied at most once: replaying the same event ID is a no-op
 * that reports `duplicate: true` instead of changing state twice.
 */

import { createHmac, timingSafeEqual } from "node:crypto";
import type { SubscriptionState, SubscriptionStatus } from "./entitlements";

export function signBillingPayload(payload: string, secret: string): string {
  const digest = createHmac("sha256", secret).update(payload).digest("hex");
  return `sha256=${digest}`;
}

export function verifyBillingSignature(
  payload: string,
  signatureHeader: string | null | undefined,
  secret: string | undefined,
): boolean {
  if (!secret || !signatureHeader) return false;
  const expected = signBillingPayload(payload, secret);
  const a = Buffer.from(expected);
  const b = Buffer.from(signatureHeader.trim());
  return a.length === b.length && timingSafeEqual(a, b);
}

export interface BillingEvent {
  id: string;
  type: string;
  data: {
    userId?: string;
    planId?: string;
    status?: string;
    currentPeriodEnd?: string | null;
    providerCustomerId?: string;
    providerSubscriptionId?: string;
  };
}

export interface AppliedEvent {
  applied: boolean;
  duplicate: boolean;
  subscription: SubscriptionState | null;
}

const STATUS_BY_EVENT: Record<string, SubscriptionStatus> = {
  "checkout.session.completed": "active",
  "customer.subscription.created": "active",
  "customer.subscription.deleted": "cancelled",
  "invoice.payment_failed": "past_due",
  "invoice.paid": "active",
};

function statusForEvent(event: BillingEvent): SubscriptionStatus | null {
  if (event.type === "customer.subscription.updated") {
    const raw = event.data.status;
    if (
      raw === "active" ||
      raw === "trialing" ||
      raw === "past_due" ||
      raw === "cancelled" ||
      raw === "incomplete"
    ) {
      return raw;
    }
    return null;
  }
  return STATUS_BY_EVENT[event.type] ?? null;
}

/**
 * In-process event log + subscription state, keyed by user. The durable
 * home is the `billing_events` + `subscriptions` tables; swapping the store
 * later does not change the transition logic.
 */
export class BillingEventStore {
  private seenEventIds = new Set<string>();
  private subscriptions = new Map<string, SubscriptionState>();

  apply(event: BillingEvent): AppliedEvent {
    const userId = event.data.userId;
    if (!userId) {
      return { applied: false, duplicate: false, subscription: null };
    }
    if (this.seenEventIds.has(event.id)) {
      return {
        applied: false,
        duplicate: true,
        subscription: this.subscriptions.get(userId) ?? null,
      };
    }
    const status = statusForEvent(event);
    if (!status) {
      return {
        applied: false,
        duplicate: false,
        subscription: this.subscriptions.get(userId) ?? null,
      };
    }
    this.seenEventIds.add(event.id);
    const previous = this.subscriptions.get(userId);
    const next: SubscriptionState = {
      planId: event.data.planId ?? previous?.planId ?? "free",
      status,
      currentPeriodEnd: event.data.currentPeriodEnd
        ? new Date(event.data.currentPeriodEnd)
        : (previous?.currentPeriodEnd ?? null),
    };
    this.subscriptions.set(userId, next);
    return { applied: true, duplicate: false, subscription: next };
  }

  getSubscription(userId: string): SubscriptionState | null {
    return this.subscriptions.get(userId) ?? null;
  }
}

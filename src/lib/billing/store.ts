/**
 * Billing store abstraction (Stage 4A).
 *
 * One interface behind which both the in-process store (default, tests) and
 * the durable Drizzle store (`usage_counters` + `billing_events` +
 * `subscriptions` tables) sit, so routes never change when the durable home
 * is switched on. Switching is explicit: BILLING_STORE=db plus a configured
 * DATABASE_URL; otherwise everything stays in-process and inert.
 */

import type { SubscriptionState, SubscriptionStatus } from "./entitlements";
import type { UsageMetric } from "./enforcement";
import type { BillingEvent } from "./webhooks";

export interface BillingStore {
  getSubscription(userId: string): Promise<SubscriptionState | null>;
  upsertSubscription(
    userId: string,
    subscription: SubscriptionState,
  ): Promise<void>;
  getUsage(
    subject: string,
    metric: UsageMetric,
    periodKey: string,
  ): Promise<number>;
  incrementUsage(
    subject: string,
    metric: UsageMetric,
    periodKey: string,
    amount: number,
  ): Promise<number>;
  /** Returns true when the event was new, false for a duplicate replay. */
  recordEvent(event: BillingEvent): Promise<boolean>;
}

export class InMemoryBillingStore implements BillingStore {
  private subscriptions = new Map<string, SubscriptionState>();
  private usage = new Map<string, number>();
  private eventIds = new Set<string>();

  async getSubscription(userId: string) {
    return this.subscriptions.get(userId) ?? null;
  }

  async upsertSubscription(userId: string, subscription: SubscriptionState) {
    this.subscriptions.set(userId, subscription);
  }

  async getUsage(subject: string, metric: UsageMetric, periodKey: string) {
    return this.usage.get(`${subject}:${metric}:${periodKey}`) ?? 0;
  }

  async incrementUsage(
    subject: string,
    metric: UsageMetric,
    periodKey: string,
    amount: number,
  ) {
    const key = `${subject}:${metric}:${periodKey}`;
    const next = (this.usage.get(key) ?? 0) + amount;
    this.usage.set(key, next);
    return next;
  }

  async recordEvent(event: BillingEvent) {
    if (this.eventIds.has(event.id)) return false;
    this.eventIds.add(event.id);
    return true;
  }
}

/** Pure row → state mapping, shared by the durable store and smoke tests. */
export function subscriptionRowToState(row: {
  planId: string;
  status: string;
  currentPeriodEnd: Date | null;
}): SubscriptionState {
  const status: SubscriptionStatus =
    row.status === "active" ||
    row.status === "trialing" ||
    row.status === "past_due" ||
    row.status === "cancelled" ||
    row.status === "incomplete"
      ? row.status
      : "incomplete";
  return {
    planId: row.planId,
    status,
    currentPeriodEnd: row.currentPeriodEnd,
  };
}

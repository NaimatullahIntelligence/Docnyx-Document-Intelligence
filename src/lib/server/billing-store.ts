/**
 * Durable billing store (Stage 4A) over the Stage 3 schema tables.
 *
 * Selected only when BILLING_STORE=db and DATABASE_URL is configured;
 * otherwise the in-process store is used and nothing touches a database.
 * Migrations are NOT applied by this code — see
 * docs/architecture/migration-apply-checklist.md.
 */

import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { billingEvents, subscriptions, usageCounters } from "@/lib/schema/billing";
import {
  InMemoryBillingStore,
  subscriptionRowToState,
  type BillingStore,
} from "@/lib/billing/store";
import type { SubscriptionState } from "@/lib/billing/entitlements";
import type { UsageMetric } from "@/lib/billing/enforcement";
import type { BillingEvent } from "@/lib/billing/webhooks";

export class DrizzleBillingStore implements BillingStore {
  async getSubscription(userId: string): Promise<SubscriptionState | null> {
    const rows = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.userId, userId))
      .limit(1);
    return rows[0] ? subscriptionRowToState(rows[0]) : null;
  }

  async upsertSubscription(
    userId: string,
    subscription: SubscriptionState,
  ): Promise<void> {
    const values = {
      id: `sub_${userId}`,
      userId,
      planId: subscription.planId ?? "free",
      status: subscription.status ?? "incomplete",
      currentPeriodEnd: subscription.currentPeriodEnd ?? null,
      updatedAt: new Date(),
    };
    await db
      .insert(subscriptions)
      .values(values)
      .onConflictDoUpdate({
        target: subscriptions.id,
        set: {
          planId: values.planId,
          status: values.status,
          currentPeriodEnd: values.currentPeriodEnd,
          updatedAt: values.updatedAt,
        },
      });
  }

  async getUsage(
    subject: string,
    metric: UsageMetric,
    periodKey: string,
  ): Promise<number> {
    const rows = await db
      .select()
      .from(usageCounters)
      .where(
        and(
          eq(usageCounters.userId, subject),
          eq(usageCounters.metric, metric),
          eq(usageCounters.periodKey, periodKey),
        ),
      )
      .limit(1);
    return rows[0]?.count ?? 0;
  }

  async incrementUsage(
    subject: string,
    metric: UsageMetric,
    periodKey: string,
    amount: number,
  ): Promise<number> {
    const rows = await db
      .insert(usageCounters)
      .values({
        id: `uc_${subject}_${metric}_${periodKey}`,
        userId: subject,
        metric,
        periodKey,
        count: amount,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [usageCounters.userId, usageCounters.metric, usageCounters.periodKey],
        set: {
          count: sql`${usageCounters.count} + ${amount}`,
          updatedAt: new Date(),
        },
      })
      .returning({ count: usageCounters.count });
    return rows[0]?.count ?? amount;
  }

  async recordEvent(event: BillingEvent): Promise<boolean> {
    const rows = await db
      .insert(billingEvents)
      .values({
        id: event.id,
        type: event.type,
        userId: event.data.userId ?? null,
        payload: JSON.stringify(event),
      })
      .onConflictDoNothing({ target: billingEvents.id })
      .returning({ id: billingEvents.id });
    return rows.length > 0;
  }
}

let cached: BillingStore | null = null;

export function getBillingStore(): BillingStore {
  if (cached) return cached;
  cached =
    process.env.BILLING_STORE === "db" && process.env.DATABASE_URL
      ? new DrizzleBillingStore()
      : new InMemoryBillingStore();
  return cached;
}

/**
 * Server-side plan-limit metering (Stage 3B, durable store in 4A).
 *
 * Usage counters and per-user subscription lookup go through the billing
 * store abstraction: in-process by default, durable tables when
 * BILLING_STORE=db. Route call sites are unchanged either way.
 *
 * When BILLING_MODE is off/unconfigured this is a no-op: no store access,
 * no metering, no blocking — behavior exactly as before billing existed.
 */

import {
  billingModeFromEnv,
  resolveEntitlements,
  type SubscriptionState,
} from "@/lib/billing/entitlements";
import {
  checkPlanLimit,
  periodKeyFor,
  PlanLimitError,
  type UsageMetric,
} from "@/lib/billing/enforcement";
import { getBillingStore } from "./billing-store";

/**
 * Check the plan limit for `metric` and, if allowed, meter `amount` units.
 * Throws PlanLimitError (429, code plan_limit_exceeded) when blocked.
 * With a userId, the subscription is looked up per-user from the store;
 * anonymous callers share the "anonymous" Free bucket in test mode.
 */
export async function enforcePlanLimit(
  metric: UsageMetric,
  amount = 1,
  options: {
    subject?: string;
    userId?: string;
    subscription?: SubscriptionState | null;
    now?: Date;
  } = {},
): Promise<void> {
  if (billingModeFromEnv() === "off") return;

  const store = getBillingStore();
  const subject = options.userId ?? options.subject ?? "anonymous";
  const subscription =
    options.subscription ??
    (options.userId ? await store.getSubscription(options.userId) : null);
  const entitlements = resolveEntitlements(subscription);

  const now = options.now ?? new Date();
  const periodKey = periodKeyFor(now);
  const used = await store.getUsage(subject, metric, periodKey);
  const decision = checkPlanLimit(entitlements, metric, used, amount);
  if (!decision.allowed) {
    throw new PlanLimitError(decision);
  }
  await store.incrementUsage(subject, metric, periodKey, amount);
}

/**
 * Server-side plan-limit metering (Stage 3B).
 *
 * In-process usage counters keyed by subject + metric + month, matching the
 * single-process deployment shape of the Stage 1C queue. The durable home is
 * the `usage_counters` table (Stage 3A schema); swapping the store later does
 * not change route call sites.
 *
 * When BILLING_MODE is off/unconfigured this is a no-op: no metering, no
 * blocking, behavior exactly as before billing existed.
 */

import {
  resolveEntitlements,
  type SubscriptionState,
} from "@/lib/billing/entitlements";
import {
  checkPlanLimit,
  periodKeyFor,
  PlanLimitError,
  type UsageMetric,
} from "@/lib/billing/enforcement";

const counters = new Map<string, number>();

function counterKey(subject: string, metric: UsageMetric, periodKey: string) {
  return `${subject}:${metric}:${periodKey}`;
}

export function currentUsage(
  subject: string,
  metric: UsageMetric,
  now = new Date(),
): number {
  return counters.get(counterKey(subject, metric, periodKeyFor(now))) ?? 0;
}

/**
 * Check the plan limit for `metric` and, if allowed, meter `amount` units.
 * Throws PlanLimitError (429, code plan_limit_exceeded) when blocked.
 * Anonymous callers share the "anonymous" Free bucket in test/live mode.
 */
export function enforcePlanLimit(
  metric: UsageMetric,
  amount = 1,
  options: {
    subject?: string;
    subscription?: SubscriptionState | null;
    now?: Date;
  } = {},
): void {
  const entitlements = resolveEntitlements(options.subscription ?? null);
  if (entitlements.billingMode === "off") return;

  const now = options.now ?? new Date();
  const subject = options.subject ?? "anonymous";
  const used = currentUsage(subject, metric, now);
  const decision = checkPlanLimit(entitlements, metric, used, amount);
  if (!decision.allowed) {
    throw new PlanLimitError(decision);
  }
  counters.set(counterKey(subject, metric, periodKeyFor(now)), used + amount);
}

/** Test helper: clear all in-process counters. */
export function resetPlanUsageForTests(): void {
  counters.clear();
}

/**
 * Billing plan definitions — single source of truth (Stage 3A).
 *
 * Test-mode only: prices are placeholders until Jan finalizes plan names and
 * pricing. Nothing here charges anyone; billing stays inert behind env flags
 * and activation is Stage 4. Free limits are no stricter than the Stage 1C
 * processing budgets already in production code.
 */

export type PlanId = "free" | "career" | "pro";

export interface PlanLimits {
  /** Document conversions per month. */
  conversionsPerMonth: number;
  /** OCR pages per month. */
  ocrPagesPerMonth: number;
  /** Document OS actions per month. */
  osActionsPerMonth: number;
  /** Saved CV versions kept. */
  cvVersions: number;
  /** Library storage in megabytes. */
  storageMb: number;
  /** AI spend ceiling per day, in US cents. */
  aiSpendCeilingCentsPerDay: number;
}

export interface PlanDefinition {
  id: PlanId;
  name: string;
  /** Placeholder test-mode price in US cents/month. Not a live price. */
  priceCentsPerMonth: number;
  limits: PlanLimits;
}

export const PLANS: Record<PlanId, PlanDefinition> = {
  free: {
    id: "free",
    name: "Free",
    priceCentsPerMonth: 0,
    limits: {
      conversionsPerMonth: 100,
      ocrPagesPerMonth: 200,
      osActionsPerMonth: 100,
      cvVersions: 5,
      storageMb: 100,
      aiSpendCeilingCentsPerDay: 50,
    },
  },
  career: {
    id: "career",
    name: "Career",
    // Placeholder (test mode): previously referenced as $9/mo in CV copy.
    priceCentsPerMonth: 900,
    limits: {
      conversionsPerMonth: 1000,
      ocrPagesPerMonth: 2000,
      osActionsPerMonth: 1000,
      cvVersions: 50,
      storageMb: 1000,
      aiSpendCeilingCentsPerDay: 500,
    },
  },
  pro: {
    id: "pro",
    name: "Pro",
    // Placeholder (test mode) until Jan sets final pricing.
    priceCentsPerMonth: 1900,
    limits: {
      conversionsPerMonth: 5000,
      ocrPagesPerMonth: 10000,
      osActionsPerMonth: 5000,
      cvVersions: 250,
      storageMb: 5000,
      aiSpendCeilingCentsPerDay: 2000,
    },
  },
};

export const PLAN_IDS: PlanId[] = ["free", "career", "pro"];

export function isPlanId(value: unknown): value is PlanId {
  return value === "free" || value === "career" || value === "pro";
}

/** Unknown or missing plan IDs fall back to Free — never to a paid plan. */
export function getPlan(planId: string | null | undefined): PlanDefinition {
  return isPlanId(planId) ? PLANS[planId] : PLANS.free;
}

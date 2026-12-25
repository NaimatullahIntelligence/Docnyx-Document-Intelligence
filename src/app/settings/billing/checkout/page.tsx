import type { Metadata } from "next";
import { PageShell } from "@/components/page-header";
import { CheckoutView } from "@/components/checkout-view";
import { getPlan, isPlanId } from "@/lib/billing/plans";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "Checkout — DOCNYX",
  description: "Review your DOCNYX plan in test mode. No real charge is made.",
};

export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const { plan: planParam } = await searchParams;
  const plan = getPlan(isPlanId(planParam) ? planParam : "career");
  const priceLabel = `$${(plan.priceCentsPerMonth / 100).toFixed(2)}`;

  return (
    <PageShell width="narrow">
      <CheckoutView planId={plan.id} planName={plan.name} priceLabel={priceLabel} />
    </PageShell>
  );
}

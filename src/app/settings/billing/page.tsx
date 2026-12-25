import type { Metadata } from "next";
import { PageShell } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { PLANS, PLAN_IDS } from "@/lib/billing/plans";
import { resolveEntitlements } from "@/lib/billing/entitlements";
import { INVOICE_FIXTURE, formatMoney, invoiceTotalCents } from "@/lib/billing/invoices";
import { getBillingStore } from "@/lib/server/billing-store";
import { periodKeyFor } from "@/lib/billing/enforcement";
import { BillingActions } from "./billing-actions";
import { T } from "@/components/i18n/text";
import Link from "next/link";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "Billing — DOCNYX",
  description: "Current plan, usage against limits, and invoices.",
};

export const dynamic = "force-dynamic";

/**
 * Account billing page (Stage 3D).
 * Billing is test-mode/inert until Stage 4: current plan resolves to Free
 * while unconfigured, upgrade/downgrade/cancel run through the test
 * checkout adapter, and no real charge is ever made.
 */
export default async function BillingPage() {
  const entitlements = resolveEntitlements(null);
  const store = getBillingStore();
  const periodKey = periodKeyFor(new Date());
  const usageRows = [
    {
      label: "Conversions",
      used: await store.getUsage("anonymous", "conversions", periodKey),
      limit: entitlements.limits.conversionsPerMonth,
    },
    {
      label: "OCR pages",
      used: await store.getUsage("anonymous", "ocrPages", periodKey),
      limit: entitlements.limits.ocrPagesPerMonth,
    },
    {
      label: "Document OS actions",
      used: await store.getUsage("anonymous", "osActions", periodKey),
      limit: entitlements.limits.osActionsPerMonth,
    },
  ];
  const invoices = entitlements.billingMode === "test" ? [INVOICE_FIXTURE] : [];

  return (
    <PageShell>
      <h1 className="mb-6 text-2xl font-semibold"><T k="billing.title" /></h1>
      <div className="space-y-8">
        <section>
          <h2 className="text-lg font-semibold"><T k="billing.currentPlan" /></h2>
          <p className="mt-2 flex items-center gap-2">
            <Badge>{entitlements.plan.name}</Badge>
            {entitlements.billingMode !== "live" ? (
              <span className="text-sm text-muted-foreground">
                <T k="billing.testMode" />
              </span>
            ) : null}
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold"><T k="billing.usage" /></h2>
          <ul className="mt-2 space-y-1 text-sm">
            {usageRows.map((row) => (
              <li key={row.label}>
                {row.label}: {row.used} / {row.limit}
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold"><T k="pricing.comparisonHeading" /></h2>
          <ul className="mt-2 space-y-2 text-sm">
            {PLAN_IDS.map((id) => (
              <li key={id}>
                <strong>{PLANS[id].name}</strong> —{" "}
                {formatMoney(PLANS[id].priceCentsPerMonth)}/month
              </li>
            ))}
          </ul>
          <BillingActions currentPlanId={entitlements.planId} />
        </section>

        <section>
          <h2 className="text-lg font-semibold"><T k="billing.invoices" /></h2>
          {invoices.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground"><T k="billing.noInvoices" /></p>
          ) : (
            <ul className="mt-2 space-y-1 text-sm">
              {invoices.map((invoice) => (
                <li key={invoice.id}>
                  <Link
                    href={`/settings/billing/invoices/${invoice.id}`}
                    className="text-primary hover:underline"
                  >
                    {invoice.number}
                  </Link>{" "}
                  — {formatMoney(invoiceTotalCents(invoice), invoice.currency)} ({invoice.status})
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </PageShell>
  );
}

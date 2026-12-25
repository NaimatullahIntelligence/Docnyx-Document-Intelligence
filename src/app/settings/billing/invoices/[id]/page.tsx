import type { Metadata } from "next";
import { PageShell } from "@/components/page-header";
import { InvoiceDetailView } from "@/components/invoice-detail-view";
import { resolveEntitlements } from "@/lib/billing/entitlements";
import { INVOICE_FIXTURE } from "@/lib/billing/invoices";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "Invoice — DOCNYX",
  description: "Invoice details for your DOCNYX billing account.",
};

export const dynamic = "force-dynamic";

/**
 * Invoice detail (Stage 5Y). Billing is test-mode/inert: the only
 * invoice that exists today is the deterministic test fixture, shown
 * with its test-mode badge. No live charge is ever made.
 */
export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const entitlements = resolveEntitlements(null);
  const invoice =
    entitlements.billingMode === "test" && id === INVOICE_FIXTURE.id
      ? INVOICE_FIXTURE
      : null;

  return (
    <PageShell>
      <InvoiceDetailView invoice={invoice} />
    </PageShell>
  );
}

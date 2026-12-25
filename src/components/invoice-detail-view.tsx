"use client";

import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";
import { useT } from "@/components/i18n/text";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMoney, invoiceTotalCents, type Invoice } from "@/lib/billing/invoices";
import { getPlan } from "@/lib/billing/plans";

/**
 * Invoice detail surface (Stage 5Y). Frontend wiring over the existing
 * invoice model; billing stays test-mode/inert and the test-mode badge
 * and note are always shown for test invoices. All copy comes from the
 * bilingual dictionary.
 */
export function InvoiceDetailView({ invoice }: { invoice: Invoice | null }) {
  const t = useT();

  if (!invoice) {
    return (
      <div className="rounded-xl border border-dashed p-12 text-center">
        <p className="font-medium">{t("invoiceDetail.notFoundHeading")}</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
          {t("invoiceDetail.notFoundLine")}
        </p>
        <Button asChild className="mt-6">
          <Link href="/settings/billing">{t("invoiceDetail.backLink")}</Link>
        </Button>
      </div>
    );
  }

  const plan = getPlan(invoice.planId);
  const total = formatMoney(invoiceTotalCents(invoice), invoice.currency);
  const statusLabel =
    invoice.status === "paid"
      ? t("invoice.paid")
      : invoice.status === "open"
        ? t("invoice.unpaid")
        : invoice.status;

  return (
    <div>
      <Link
        href="/settings/billing"
        className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
        {t("invoiceDetail.backLink")}
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">
          {t("invoiceDetail.heading").replace("{invoice_number}", invoice.number)}
        </h1>
        {invoice.testMode ? <Badge variant="outline">TEST MODE</Badge> : null}
        <Badge variant={invoice.status === "paid" ? "success" : "outline"}>{statusLabel}</Badge>
      </div>
      {invoice.testMode ? (
        <p className="mt-2 text-sm text-muted-foreground">{t("invoiceDetail.testModeNote")}</p>
      ) : null}

      <section className="mt-8 rounded-xl border bg-card p-5">
        <dl className="space-y-1 text-sm text-muted-foreground">
          <div>
            {t("invoice.number")}: {invoice.number}
          </div>
          <div>
            {t("invoice.issueDate")}: {invoice.issuedAt}
          </div>
          {invoice.dueAt ? (
            <div>
              {t("invoice.dueDate")}: {invoice.dueAt}
            </div>
          ) : null}
          <div>
            {t("invoiceDetail.billingPeriodLabel")}: {plan.name}
          </div>
          <div>
            {t("invoice.status")}: {statusLabel}
          </div>
        </dl>

        <table className="mt-6 w-full border-collapse text-sm">
          <thead>
            <tr className="bg-muted/50 text-start">
              <th className="px-4 py-3 font-medium">{t("invoice.description")}</th>
              <th className="px-4 py-3 text-end font-medium">{t("invoice.amount")}</th>
            </tr>
          </thead>
          <tbody>
            {invoice.lines.map((line, index) => (
              <tr key={index} className="border-t">
                <td className="px-4 py-3">{line.description}</td>
                <td className="px-4 py-3 text-end">
                  {formatMoney(line.amountCents, invoice.currency)}
                </td>
              </tr>
            ))}
            <tr className="border-t font-medium">
              <td className="px-4 py-3">{t("invoice.total")}</td>
              <td className="px-4 py-3 text-end">{total}</td>
            </tr>
          </tbody>
        </table>

        <div className="mt-6">
          <Button
            variant="outline"
            aria-label={t("invoiceDetail.ariaPrint").replace("{invoice_number}", invoice.number)}
            onClick={() => window.print()}
          >
            <Printer className="me-1 h-4 w-4" />
            {t("invoiceDetail.printButton")}
          </Button>
        </div>
      </section>
    </div>
  );
}

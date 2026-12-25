/**
 * Invoices / receipts model + HTML render (Stage 3D).
 *
 * Rendering is deterministic and dependency-free so the same invoice always
 * produces the same document; PDF export reuses the existing conversion
 * pipeline in Stage 4. Amounts are integer cents, test-mode only for now.
 */

import { getPlan, type PlanId } from "./plans";

export type InvoiceStatus = "draft" | "open" | "paid" | "void" | "uncollectible";

export interface InvoiceLine {
  description: string;
  amountCents: number;
}

export interface Invoice {
  id: string;
  number: string;
  userId: string;
  planId: PlanId;
  status: InvoiceStatus;
  currency: string;
  lines: InvoiceLine[];
  issuedAt: string;
  dueAt?: string;
  paidAt?: string;
  testMode: boolean;
}

export function invoiceTotalCents(invoice: Invoice): number {
  return invoice.lines.reduce((sum, line) => sum + line.amountCents, 0);
}

export function formatMoney(cents: number, currency = "USD"): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}${currency} ${(abs / 100).toFixed(2)}`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderInvoiceHtml(invoice: Invoice): string {
  const plan = getPlan(invoice.planId);
  const total = formatMoney(invoiceTotalCents(invoice), invoice.currency);
  const rows = invoice.lines
    .map(
      (line) =>
        `<tr><td>${escapeHtml(line.description)}</td><td style="text-align:right">${formatMoney(line.amountCents, invoice.currency)}</td></tr>`,
    )
    .join("");
  const testBadge = invoice.testMode
    ? `<p style="color:#b45309"><strong>TEST MODE</strong> — no real charge was made.</p>`
    : "";
  return [
    `<!doctype html><html><head><meta charset="utf-8"><title>Invoice ${escapeHtml(invoice.number)}</title></head><body>`,
    `<h1>DOCNYX invoice ${escapeHtml(invoice.number)}</h1>`,
    testBadge,
    `<p>Plan: ${escapeHtml(plan.name)}<br>Status: ${invoice.status}<br>Issued: ${escapeHtml(invoice.issuedAt)}</p>`,
    `<table><thead><tr><th>Description</th><th style="text-align:right">Amount</th></tr></thead><tbody>${rows}</tbody>`,
    `<tfoot><tr><td><strong>Total</strong></td><td style="text-align:right"><strong>${total}</strong></td></tr></tfoot></table>`,
    `</body></html>`,
  ].join("\n");
}

/** Deterministic fixture used by smoke tests and the billing page preview. */
export const INVOICE_FIXTURE: Invoice = {
  id: "in_test_fixture",
  number: "INV-TEST-0001",
  userId: "user_fixture",
  planId: "career",
  status: "paid",
  currency: "USD",
  lines: [{ description: "Career plan — monthly (test mode)", amountCents: 900 }],
  issuedAt: "2026-12-25",
  paidAt: "2026-12-25",
  testMode: true,
};

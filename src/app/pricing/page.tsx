import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageShell } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "DOCNYX pricing: free conversion, OCR and extraction tools. Bring your own AI key, or add Pro for higher limits.",
};

const PLANS = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    highlight: false,
    features: [
      "PDF conversion (Word, Excel, text, HTML, images)",
      "PDF merge, split, compress, rotate, watermark, page numbers",
      "OCR up to 25 MB per file, English and Arabic",
      "Table detection, entity extraction, document classification",
      "Document comparison",
      "Spreadsheet analysis and document generation",
      "25 MB per file, no account required",
    ],
    cta: "Start free",
    href: "/tools",
  },
  {
    name: "Pro",
    price: "$12",
    period: "per month",
    highlight: true,
    features: [
      "Everything in Free",
      "Optional account with a synced processing history",
      "AI summaries and document chat with page citations",
      "Multi-document conversations",
      "Batch processing",
      "Translation with layout preservation",
      "Larger file limits and processing priority",
      "Bring your own AI key, or use our managed credits",
    ],
    cta: "Join the waitlist",
    href: "/chat",
  },
  {
    name: "Career",
    price: "$9",
    period: "per month",
    highlight: false,
    features: [
      "Everything in Free",
      "Unlimited CV versions with history and restore",
      "Premium CV and cover-letter templates",
      "CV tailored to a specific job description",
      "Cover letter drafts and application packs",
      "Interview preparation prompts",
      "CV data export and deletion controls",
    ],
    cta: "Build your CV",
    href: "/cv/builder",
  },
  {
    name: "Business",
    price: "$49",
    period: "per month",
    highlight: false,
    features: [
      "Everything in Pro",
      "Team workspaces and shared libraries",
      "Workflow automation and batch jobs",
      "API access with usage dashboard",
      "Team permissions and audit logs",
      "Volume pricing and priority support",
    ],
    cta: "Contact us",
    href: "/pricing",
  },
];

export default function PricingPage() {
  return (
    <PageShell width="default">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">Simple, honest pricing</h1>
        <p className="mt-3 text-muted-foreground text-pretty">
          The utility tools stay free. You pay when you want managed AI processing, batch workloads and team features.
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          Billing is being prepared. Until then, every tool is free to use with your own AI provider key.
        </p>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {PLANS.map((plan) => (
          <div
            key={plan.name}
            className={`flex flex-col rounded-2xl border p-6 ${
              plan.highlight ? "border-primary bg-card shadow-md ring-1 ring-primary/15" : "bg-card"
            }`}
          >
            {plan.highlight ? (
              <Badge className="mb-3 w-fit">Most useful</Badge>
            ) : null}
            <p className="font-medium">{plan.name}</p>
            <p className="mt-3">
              <span className="text-4xl font-semibold">{plan.price}</span>
              <span className="ms-1 text-sm text-muted-foreground">{plan.period}</span>
            </p>
            <ul className="mt-6 flex-1 space-y-2.5 text-sm">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  <span className="text-muted-foreground">{feature}</span>
                </li>
              ))}
            </ul>
            <Button asChild className="mt-6" variant={plan.highlight ? "default" : "outline"}>
              <Link href={plan.href}>{plan.cta}</Link>
            </Button>
          </div>
        ))}
      </div>

      <div className="mt-12 rounded-xl border border-border bg-muted/30 p-6 text-sm text-muted-foreground">
        <p className="font-medium text-foreground">A note on AI costs</p>
        <p className="mt-2">
          AI features run through your own provider credentials, so your AI bill is your bill — we never resell unbounded
          processing. Pro and Business add managed credits only where you want us to run inference on your behalf.
        </p>
      </div>
    </PageShell>
  );
}

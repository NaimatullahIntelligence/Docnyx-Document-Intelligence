import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { TOOLS, CATEGORY_LABELS, CATEGORY_ORDER } from "@/lib/tools/catalog";

export const metadata: Metadata = {
  title: "All Document Tools",
  description:
    "Every DOCNYX tool: PDF conversion, PDF manipulation, OCR, document intelligence, comparison and translation.",
};

export default function ToolsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">All document tools</h1>
        <p className="mt-3 text-muted-foreground">
          {TOOLS.length} working tools for converting, digitising, analysing and comparing documents. Pick a tool, drop a
          file, download the result.
        </p>
      </div>

      <div className="mt-10 space-y-12">
        {CATEGORY_ORDER.map((category) => {
          const tools = TOOLS.filter((tool) => tool.category === category);
          if (tools.length === 0) return null;
          return (
            <section key={category}>
              <h2 className="text-xl font-semibold tracking-tight">{CATEGORY_LABELS[category]}</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {tools.map((tool) => (
                  <Link
                    key={tool.slug}
                    href={`/tools/${tool.slug}`}
                    className="group flex flex-col rounded-xl border bg-card p-5 transition-shadow hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-medium group-hover:text-blue-600">{tool.name}</p>
                      <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{tool.tagline}</p>
                    {tool.requiresAi ? (
                      <Badge variant="outline" className="mt-3 w-fit text-[10px]">
                        AI provider required
                      </Badge>
                    ) : null}
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

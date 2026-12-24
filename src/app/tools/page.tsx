import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { JsonLd } from "@/components/json-ld";
import { FavoriteToggle } from "@/components/favorite-toggle";
import { RecentTools } from "@/components/recent-tools";
import { PageHeader, PageShell } from "@/components/page-header";
import { TOOLS, CATEGORY_LABELS, CATEGORY_ORDER } from "@/lib/tools/catalog";
import { PAGE_SEO, buildMetadata } from "@/lib/seo";
import { breadcrumbSchema, itemListSchema } from "@/lib/structured-data";

export const metadata: Metadata = buildMetadata(PAGE_SEO.tools);

export default function ToolsPage() {
  return (
    <PageShell width="wide">
      <JsonLd
        data={[
          breadcrumbSchema([
            { label: "Home", href: "/" },
            { label: "Tools", href: "/tools" },
          ]),
          itemListSchema(TOOLS.map((tool) => ({ name: tool.name, path: `/tools/${tool.slug}` }))),
        ]}
      />
      <PageHeader
        title="All document tools"
        description={`${TOOLS.length} working tools for converting, digitising, analysing and comparing documents. Pick a tool, drop a file, download the result.`}
      />

      <RecentTools className="mt-8 empty:hidden" />

      <div className="mt-10 space-y-12">
        {CATEGORY_ORDER.map((category) => {
          const tools = TOOLS.filter((tool) => tool.category === category);
          if (tools.length === 0) return null;
          return (
            <section key={category}>
              <h2 className="text-xl font-semibold tracking-tight">{CATEGORY_LABELS[category]}</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {tools.map((tool) => (
                  <div key={tool.slug} className="relative">
                    <Link
                      href={`/tools/${tool.slug}`}
                      className="group flex h-full flex-col rounded-xl border border-border bg-card p-5 pb-11 shadow-xs transition-[border-color,box-shadow,transform] duration-200 ease-standard hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-medium group-hover:text-primary">{tool.name}</p>
                        <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 rtl:rotate-180" aria-hidden="true" />
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">{tool.tagline}</p>
                      {tool.requiresAi ? (
                        <Badge variant="outline" className="mt-3 w-fit text-2xs">
                          AI provider required
                        </Badge>
                      ) : null}
                    </Link>
                    <div className="absolute bottom-2 end-2">
                      <FavoriteToggle slug={tool.slug} name={tool.name} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </PageShell>
  );
}

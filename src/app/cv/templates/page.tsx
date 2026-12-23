import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CV_TEMPLATES, CV_TEMPLATE_CATEGORIES } from "@/lib/cv/templates";
import { COUNTRY_PACKS, CONVENTION_LABELS, paperLabel } from "@/lib/cv/countries";

export const metadata: Metadata = {
  title: "Free CV & Resume Templates — DOCNYX",
  description:
    "A maintained library of CV and resume templates: ATS-friendly, minimal, modern, technical, academic and executive layouts. Every template is free.",
  keywords: ["cv templates", "resume templates", "ats resume template", "free cv templates"],
};

export default function CvTemplatesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <span>/</span>
        <Link href="/cv" className="hover:text-foreground">CV &amp; career</Link>
        <span>/</span>
        <span>Templates</span>
      </nav>

      <div className="mt-6 max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">CV and resume templates</h1>
        <p className="mt-3 text-muted-foreground">
          {CV_TEMPLATES.length} layouts built for real hiring situations. Each one is a plain, single-purpose design —
          no stock photos, no skill bars, no icons in the margin. Pick one and open the builder.
        </p>
      </div>

      <div className="mt-12 space-y-12">
        {CV_TEMPLATE_CATEGORIES.map((category) => {
          const templates = CV_TEMPLATES.filter((template) => template.category === category.id);
          if (templates.length === 0) return null;
          return (
            <section key={category.id}>
              <h2 className="text-xl font-semibold tracking-tight">{category.label}</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {templates.map((template) => (
                  <div key={template.id} className="flex flex-col rounded-xl border bg-card p-5">
                    <p className="font-medium">{template.name}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{template.tagline}</p>
                    <p className="mt-3 text-sm text-muted-foreground">{template.description}</p>
                    <div className="mt-4 flex flex-wrap gap-1">
                      {template.tags.map((tag) => (
                        <Badge key={tag} variant="outline" className="text-[10px]">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                    <Link
                      href={`/cv/builder?template=${template.id}`}
                      className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline"
                    >
                      Use this template <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <section className="mt-16 max-w-3xl rounded-xl border bg-muted/30 p-6">
        <h2 className="text-lg font-semibold tracking-tight">What to leave out</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Many conventions are regional rather than legal. A photo, date of birth, nationality, marital status or full
          street address is common in some countries and discouraged — or unlawful to discriminate against — in others.
          Country packs on DOCNYX distinguish what is a common local convention from what is a legal requirement. Until
          you know the market you are applying in, leaving these details out is the safer choice, and it never weakens
          your CV.
        </p>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-semibold tracking-tight">Country packs</h2>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          Pick a market in the builder to set the paper size automatically and see its photo and personal-detail
          conventions. These packs describe common local expectations, not legal requirements.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {COUNTRY_PACKS.map((pack) => (
            <div key={pack.code} className="flex flex-col rounded-xl border bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium">{pack.name}</p>
                <Badge variant="outline" className="text-[10px]">{paperLabel(pack.paper)}</Badge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{pack.region}</p>
              <p className="mt-3 text-sm text-muted-foreground">{pack.summary}</p>
              <div className="mt-3 flex flex-wrap gap-1">
                <Badge variant="outline" className="text-[10px]">Photo: {CONVENTION_LABELS[pack.photo]}</Badge>
                <Badge variant="outline" className="text-[10px]">
                  Personal details: {CONVENTION_LABELS[pack.personalDetails]}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
}

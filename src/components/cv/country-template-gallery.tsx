"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  COUNTRY_TEMPLATES,
  buildCountrySampleCv,
  countryTemplatePath,
  resolveTemplate,
} from "@/lib/cv/country-templates";
import { paperLabel } from "@/lib/cv/countries";
import { renderCvHtml } from "@/lib/cv/render";

const ALL = "all";

export function CountryTemplateGallery({ initialCountry }: { initialCountry?: string }) {
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState(ALL);

  const regions = useMemo(
    () => [...new Set(COUNTRY_TEMPLATES.map((template) => template.region))].sort((a, b) => a.localeCompare(b)),
    [],
  );

  const previews = useMemo(() => {
    const map = new Map<string, string>();
    for (const template of COUNTRY_TEMPLATES) {
      const cv = buildCountrySampleCv(template.code);
      map.set(template.code, renderCvHtml(cv, resolveTemplate(cv.templateId)));
    }
    return map;
  }, []);

  const selected = initialCountry?.toUpperCase();
  const items = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return COUNTRY_TEMPLATES.filter((template) => {
      if (region !== ALL && template.region !== region) return false;
      if (!needle) return true;
      return (
        template.name.toLowerCase().includes(needle) ||
        template.code.toLowerCase() === needle ||
        template.region.toLowerCase().includes(needle)
      );
    }).sort((a, b) => {
      if (selected && a.code === selected) return -1;
      if (selected && b.code === selected) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [query, region, selected]);

  const selectedTemplate = selected ? COUNTRY_TEMPLATES.find((template) => template.code === selected) : undefined;

  return (
    <section className="mt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-semibold tracking-tight">Country templates</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {COUNTRY_TEMPLATES.length} dedicated templates, each set up for a specific job market: paper size, photo
            area, personal-detail defaults, section order and headings. Pick a country, edit your details, export.
          </p>
        </div>
        <span className="text-xs text-muted-foreground">Sample data shown in every preview</span>
      </div>

      {selectedTemplate ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/40 bg-primary/5 px-4 py-3 text-sm">
          <span>
            Showing the <strong>{selectedTemplate.name}</strong> template.
          </span>
          <span className="flex gap-3">
            <Link href={countryTemplatePath(selectedTemplate.code)} className="font-medium text-primary hover:underline">
              View template details
            </Link>
            <Link href={`/cv/builder?country=${selectedTemplate.code}`} className="font-medium text-primary hover:underline">
              Use it in the builder
            </Link>
          </span>
        </div>
      ) : null}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search a country, e.g. Saudi Arabia, Qatar, UK"
            className="ps-9"
            aria-label="Search country templates"
          />
        </div>
        <div className="sm:w-56">
          <Select value={region} onValueChange={setRegion}>
            <SelectTrigger aria-label="Filter by region">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All regions</SelectItem>
              {regions.map((value) => (
                <SelectItem key={value} value={value}>
                  {value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="mt-10 rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          No country template matches “{query}”. Try a country name or clear the filters.
        </p>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((template) => {
            const isSelected = template.code === selected;
            return (
              <article
                key={template.code}
                id={`country-${template.code}`}
                className={[
                  "flex flex-col rounded-xl border bg-card p-4 shadow-xs",
                  isSelected ? "border-primary ring-2 ring-primary/20" : "border-border",
                ].join(" ")}
              >
                <div className="relative h-52 overflow-hidden rounded-lg border bg-white">
                  <iframe
                    title={`${template.name} CV template preview`}
                    srcDoc={previews.get(template.code)}
                    className="pointer-events-none origin-top-left border-0"
                    style={{ width: "794px", height: "1123px", transform: "scale(0.32)" }}
                    loading="lazy"
                    tabIndex={-1}
                    aria-hidden="true"
                    sandbox=""
                  />
                  <span className="absolute end-2 top-2 rounded-full bg-foreground/80 px-2 py-0.5 text-2xs font-medium text-background">
                    Sample
                  </span>
                </div>

                <div className="mt-4 flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-medium">{template.name}</h3>
                    <p className="text-xs text-muted-foreground">{template.region}</p>
                  </div>
                  <Badge variant="outline" className="text-2xs">{paperLabel(template.paper)}</Badge>
                </div>

                <div className="mt-3 flex flex-wrap gap-1">
                  <Badge variant="outline" className="text-2xs">
                    {template.photo === "none" ? "No photo" : "Photo area"}
                  </Badge>
                  <Badge variant="outline" className="text-2xs">
                    {template.personalFields.length > 0 ? `${template.personalFields.length} personal fields` : "No personal details"}
                  </Badge>
                  {template.headingsAr ? (
                    <Badge variant="outline" className="text-2xs">Arabic headings</Badge>
                  ) : null}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href={`/cv/builder?country=${template.code}`}
                    className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                  >
                    Use this template <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
                  </Link>
                  <Link href={countryTemplatePath(template.code)} className="text-sm text-muted-foreground hover:text-foreground">
                    Details
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

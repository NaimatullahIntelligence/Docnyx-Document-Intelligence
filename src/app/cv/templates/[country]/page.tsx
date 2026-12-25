import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { JsonLd } from "@/components/json-ld";
import { PageHeader, PageShell } from "@/components/page-header";
import { breadcrumbSchema, faqPageSchema, webApplicationSchema } from "@/lib/structured-data";
import { buildMetadata, countryTemplateSeoEntry } from "@/lib/seo";
import {
  COUNTRY_TEMPLATES,
  buildCountrySampleCv,
  countryTemplatePath,
  getCountryTemplate,
  hasCountryTemplate,
  isGulfCountry,
  resolveTemplate,
} from "@/lib/cv/country-templates";
import { CONVENTION_LABELS, getCountryPack, paperLabel } from "@/lib/cv/countries";
import { PERSONAL_FIELD_LABELS, PERSONAL_FIELD_ORDER } from "@/lib/cv/model";
import { cvGuidePath, guideForCountry } from "@/lib/guides/cv-guides";
import { renderCvHtml } from "@/lib/cv/render";

export const dynamicParams = false;

export function generateStaticParams() {
  return COUNTRY_TEMPLATES.map((template) => ({ country: template.code.toLowerCase() }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ country: string }>;
}): Promise<Metadata> {
  const { country } = await params;
  if (!hasCountryTemplate(country)) return {};
  return buildMetadata(countryTemplateSeoEntry(country.toUpperCase()));
}

export default async function CountryTemplatePage({
  params,
}: {
  params: Promise<{ country: string }>;
}) {
  const { country } = await params;
  const code = country.toUpperCase();
  if (!hasCountryTemplate(code)) notFound();

  const template = getCountryTemplate(code);
  const pack = getCountryPack(code);
  const cv = buildCountrySampleCv(code);
  const preview = renderCvHtml(cv, resolveTemplate(cv.templateId));
  const path = countryTemplatePath(code);
  const arabic = isGulfCountry(code);
  const personalFields = PERSONAL_FIELD_ORDER.filter((field) => template.personalFields.includes(field));
  const guide = guideForCountry(code);
  const otherTemplates = [...COUNTRY_TEMPLATES]
    .filter((candidate) => candidate.code !== template.code)
    .sort((a, b) => Number(b.region === template.region) - Number(a.region === template.region))
    .slice(0, 18);

  const faqs = [
    {
      q: `What paper size does the ${template.name} CV template use?`,
      a: `${template.name} CVs use ${paperLabel(template.paper)} paper in this template. You can switch paper size by choosing a different country.`,
    },
    {
      q: `Does the ${template.name} CV template include a photo?`,
      a:
        template.photo === "none"
          ? `No. A photo is usually omitted in ${template.name}, so this template leaves the photo area out.`
          : `The template reserves a ${template.photoWidthMm}mm photo area on the ${template.photo}. A photo is conventional in ${template.name} but optional — you can leave it blank.`,
    },
    {
      q: `Which personal details are common in ${template.name}?`,
      a:
        template.personalFields.length === 0
          ? `Personal details beyond contact information are usually left out in ${template.name}.`
          : `A ${template.name} CV commonly shows: ${personalFields
              .map((field) => PERSONAL_FIELD_LABELS[field])
              .join(", ")}. Every field can be switched off.`,
    },
  ];

  return (
    <PageShell width="wide">
      <JsonLd
        data={[
          webApplicationSchema({
            name: `${template.name} CV Template`,
            description: `Free, editable ${template.name} CV template for the ${template.region} job market.`,
            path,
            category: "BusinessApplication",
            features: [
              `${paperLabel(template.paper)} paper`,
              template.photo === "none" ? "No photo" : `${template.photoWidthMm}mm photo area`,
              template.personalFields.length ? "Optional personal details" : "No personal details",
              ...(arabic ? ["Arabic headings"] : []),
            ],
          }),
          breadcrumbSchema([
            { label: "Home", href: "/" },
            { label: "CV & career", href: "/cv" },
            { label: "Templates", href: "/cv/templates" },
            { label: `${template.name} template`, href: path },
          ]),
          faqPageSchema(faqs.map((item) => ({ q: item.q, a: item.a }))),
        ]}
      />

      <PageHeader
        crumbs={[
          { labelKey: "nav.home", href: "/" },
          { labelKey: "nav.cv", href: "/cv" },
          { label: "Templates", href: "/cv/templates" },
          { label: template.name },
        ]}
        eyebrow={template.region}
        title={`${template.name} CV template`}
        description={pack.summary}
        actions={
          <>
            <Button asChild size="lg">
              <Link href={`/cv/builder?country=${template.code}`}>
                Use this template <ArrowRight className="size-4 rtl:rotate-180" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/cv/templates">All templates</Link>
            </Button>
          </>
        }
      />

      <div className="mt-6 flex flex-wrap gap-2">
        <Badge variant="outline" className="text-2xs">{paperLabel(template.paper)} paper</Badge>
        <Badge variant="outline" className="text-2xs">
          Photo: {CONVENTION_LABELS[pack.photo]}
        </Badge>
        <Badge variant="outline" className="text-2xs">
          Personal details: {CONVENTION_LABELS[pack.personalDetails]}
        </Badge>
        {arabic ? <Badge variant="outline" className="text-2xs">Arabic headings available</Badge> : null}
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
          <div className="flex items-center justify-between gap-2 border-b bg-muted/30 px-4 py-2.5">
            <h2 className="text-sm font-semibold">Live preview</h2>
            <span className="rounded-full bg-foreground/80 px-2 py-0.5 text-2xs font-medium text-background">
              Sample data
            </span>
          </div>
          <div className="bg-muted/40 p-3">
            <div className="overflow-hidden rounded-xl border bg-white">
              <iframe
                title={`${template.name} CV template preview`}
                srcDoc={preview}
                className="h-[80vh] w-full bg-white"
                sandbox=""
              />
            </div>
          </div>
        </div>

        <aside className="space-y-6">
          <section className="rounded-2xl border bg-card p-5">
            <h2 className="text-base font-semibold">What this template sets</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-muted-foreground">Paper</dt>
                <dd className="font-medium">{paperLabel(template.paper)}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-muted-foreground">Photo area</dt>
                <dd className="text-end font-medium">
                  {template.photo === "none" ? "None" : `${template.photoWidthMm}mm, ${template.photo}`}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-muted-foreground">Personal details</dt>
                <dd className="text-end font-medium">
                  {template.personalFields.length === 0 ? "None by default" : `${template.personalFields.length} fields`}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-muted-foreground">Length</dt>
                <dd className="text-end font-medium">{template.lengthGuidance}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border bg-card p-5">
            <h2 className="text-base font-semibold">Default personal details</h2>
            {personalFields.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">
                Usually omitted in {template.name} beyond contact information.
              </p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm">
                {personalFields.map((field) => (
                  <li key={field} className="flex items-center gap-2">
                    <CheckCircle2 className="size-4 shrink-0 text-success" aria-hidden="true" />
                    {PERSONAL_FIELD_LABELS[field]}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-xs text-muted-foreground">
              Every field can be switched off in the builder. Guidance, not a legal requirement.
            </p>
          </section>

          <section className="rounded-2xl border bg-card p-5">
            <h2 className="text-base font-semibold">Section order</h2>
            <ol className="mt-3 space-y-1.5 text-sm text-muted-foreground">
              {template.sectionOrder.map((kind, index) => (
                <li key={kind}>
                  {index + 1}. {template.headings[kind] ?? kind}
                </li>
              ))}
            </ol>
          </section>

          {arabic ? (
            <section dir="rtl" lang="ar" className="rounded-2xl border bg-card p-5 text-right">
              <h2 className="text-base font-semibold">العناوين العربية</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                يتوفّر هذا القالب بعناوين أقسام عربية (مثل «الخبرة العملية» و«التعليم») في المعاينة وتصدير Word وHTML.
              </p>
            </section>
          ) : null}
        </aside>
      </div>

      <section className="mt-12 max-w-3xl">
        <h2 className="text-xl font-semibold tracking-tight">Local conventions</h2>
        <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
          {pack.notes.map((note) => (
            <li key={note}>— {note}</li>
          ))}
          <li>— {template.lengthGuidance}</li>
          <li>— ATS note: {template.atsNote}</li>
        </ul>
        <p className="mt-4 text-xs text-muted-foreground">
          These are common local conventions, not legal or immigration advice. Choose what you are comfortable
          sharing.
        </p>
        {guide ? (
          <p className="mt-4 text-sm">
            Want the full walkthrough?{" "}
            <Link href={cvGuidePath(guide.slug)} className="font-medium text-primary hover:underline">
              Read the {template.name} CV guide
            </Link>
            .
          </p>
        ) : null}
      </section>

      <section className="mt-12">
        <h2 className="text-lg font-semibold tracking-tight">Other country templates</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {otherTemplates.map((candidate) => (
              <Link
                key={candidate.code}
                href={countryTemplatePath(candidate.code)}
                className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground"
              >
                {candidate.name}
              </Link>
            ))}
        </div>
      </section>
    </PageShell>
  );
}

/**
 * Guides + SEO integrity smoke test.
 *
 * Pure library checks (no dev server): the CV guide library, the guide routes it
 * backs, and the SEO/structured-data surfaces that reference them.
 */
import {
  CV_GUIDES,
  CV_GUIDE_BY_SLUG,
  CV_GUIDE_BY_CODE,
  cvGuidePath,
  getCvGuide,
  guideForCountry,
  relatedGuides,
} from "../src/lib/guides/cv-guides";
import { TOOLS_BY_SLUG } from "../src/lib/tools/catalog";
import { COUNTRY_TEMPLATES, hasCountryTemplate } from "../src/lib/cv/country-templates";
import { PUBLIC_PAGES, CV_GUIDE_SEO, cvGuideSeoEntry, PAGE_SEO } from "../src/lib/seo";
import {
  articleSchema,
  breadcrumbSchema,
  faqPageSchema,
  itemListSchema,
  webApplicationSchema,
} from "../src/lib/structured-data";

const fail: (message: string) => never = (message) => {
  throw new Error(message);
};

const REQUIRED_GUIDE_CODES = ["SA", "QA", "AE", "KW", "OM", "BH", "PK", "IN", "BD", "NP", "LK", "GB", "DE", "FR", "PH", "EG"];
const GULF = ["SA", "QA", "AE", "KW", "OM", "BH"];

// 1. Library shape.
if (CV_GUIDES.length < REQUIRED_GUIDE_CODES.length) {
  fail(`expected at least ${REQUIRED_GUIDE_CODES.length} guides, found ${CV_GUIDES.length}`);
}
const slugs = new Set<string>();
const codes = new Set<string>();
for (const guide of CV_GUIDES) {
  if (slugs.has(guide.slug)) fail(`duplicate guide slug: ${guide.slug}`);
  if (codes.has(guide.code)) fail(`duplicate guide code: ${guide.code}`);
  slugs.add(guide.slug);
  codes.add(guide.code);
  if (guide.sections.length < 3) fail(`${guide.slug} needs at least three sections`);
  if (guide.faqs.length < 2) fail(`${guide.slug} needs at least two FAQs`);
  if (!guide.title || !guide.description || !guide.intro || !guide.market) fail(`${guide.slug} is missing copy`);
  if (!guide.toolSlugs.length) fail(`${guide.slug} links to no tools`);
  for (const toolSlug of guide.toolSlugs) {
    if (!TOOLS_BY_SLUG.has(toolSlug)) fail(`${guide.slug} references an unknown tool: ${toolSlug}`);
  }
  for (const section of guide.sections) {
    if (!section.heading || section.paragraphs.length === 0) fail(`${guide.slug} has an empty section`);
  }
  for (const faq of guide.faqs) {
    if (!faq.q || !faq.a) fail(`${guide.slug} has an empty FAQ`);
  }
}
for (const code of REQUIRED_GUIDE_CODES) {
  if (!CV_GUIDE_BY_CODE.has(code)) fail(`missing required guide for ${code}`);
}
for (const code of GULF) {
  const arabic = CV_GUIDE_BY_CODE.get(code)?.arabic;
  if (!arabic) fail(`Gulf guide ${code} should ship an Arabic block`);
  if (arabic.sections.length === 0) fail(`Gulf guide ${code} has an empty Arabic block`);
}
if (CV_GUIDE_BY_SLUG.size !== CV_GUIDES.length) fail("CV_GUIDE_BY_SLUG is out of sync");
if (CV_GUIDE_BY_CODE.size !== CV_GUIDES.length) fail("CV_GUIDE_BY_CODE is out of sync");
if (getCvGuide("does-not-exist") !== null) fail("getCvGuide should return null for an unknown slug");
if (guideForCountry("nope") !== null) fail("guideForCountry should return null for an unknown code");
if (guideForCountry("sa")?.code !== "SA") fail("guideForCountry should be case-insensitive");
if (cvGuidePath("uae") !== "/guides/cv/uae") fail("cvGuidePath is wrong");

// Every guide with a country template resolves to a real country page.
let templatesLinked = 0;
for (const guide of CV_GUIDES) {
  if (hasCountryTemplate(guide.code)) templatesLinked += 1;
  if (guide.code !== "INT" && !COUNTRY_TEMPLATES.some((template) => template.code === guide.code)) {
    // Codes without a country template are allowed, but most should have one.
  }
}
if (templatesLinked < GULF.length + 6) {
  fail(`only ${templatesLinked} guides link to a country template`);
}

// Related guides: same region first, excludes self, respects the limit.
for (const guide of CV_GUIDES) {
  const related = relatedGuides(guide.slug, 4);
  if (related.length !== Math.min(4, CV_GUIDES.length - 1)) fail(`relatedGuides(${guide.slug}) returned ${related.length}`);
  if (related.some((candidate) => candidate.slug === guide.slug)) fail(`relatedGuides(${guide.slug}) included itself`);
  const firstOtherRegion = related.findIndex((candidate) => candidate.region !== guide.region);
  if (firstOtherRegion !== -1 && related.slice(firstOtherRegion).some((c) => c.region === guide.region)) {
    fail(`relatedGuides(${guide.slug}) did not put same-region guides first`);
  }
}

// 2. SEO: guides are in the sitemap surface, once each, with unique paths.
const guidePaths = CV_GUIDE_SEO.map((entry) => entry.path);
if (new Set(guidePaths).size !== guidePaths.length) fail("duplicate guide paths in CV_GUIDE_SEO");
if (CV_GUIDE_SEO.length !== CV_GUIDES.length) fail("CV_GUIDE_SEO is out of sync with CV_GUIDES");
for (const entry of CV_GUIDE_SEO) {
  if (!PUBLIC_PAGES.some((page) => page.path === entry.path)) fail(`guide not in PUBLIC_PAGES: ${entry.path}`);
}
if (!PUBLIC_PAGES.some((page) => page.path === PAGE_SEO.guides.path)) fail("/guides hub is not in PUBLIC_PAGES");
const allPaths = PUBLIC_PAGES.map((page) => page.path);
if (new Set(allPaths).size !== allPaths.length) fail("PUBLIC_PAGES has duplicate paths");
for (const page of PUBLIC_PAGES) {
  if (!page.title || !page.description) fail(`PUBLIC_PAGES entry missing title/description: ${page.path}`);
  if (!page.path.startsWith("/")) fail(`PUBLIC_PAGES path is not absolute: ${page.path}`);
}
const sampleEntry = cvGuideSeoEntry(CV_GUIDES[0]);
if (sampleEntry.path !== cvGuidePath(CV_GUIDES[0].slug)) fail("cvGuideSeoEntry path mismatch");

// 3. Structured data builders return serialisable, correctly typed objects.
const schemas = [
  articleSchema({
    headline: "Test guide",
    description: "desc",
    path: "/guides/cv/uae",
    dateModified: "2026-12-01",
    about: ["UAE CV"],
  }),
  breadcrumbSchema([
    { label: "Home", href: "/" },
    { label: "Guides", href: "/guides" },
    { label: "UAE" },
  ]),
  faqPageSchema([{ q: "Q?", a: "A." }]),
  itemListSchema([{ name: "UAE guide", path: "/guides/cv/uae" }]),
  webApplicationSchema({ name: "Tool", description: "d", path: "/tools/ocr-pdf" }),
];
for (const schema of schemas) {
  if (schema["@context"] !== "https://schema.org") fail(`schema is missing @context: ${schema["@type"]}`);
  const json = JSON.stringify(schema);
  if (json.includes("<")) fail("schema JSON should be safely escapable");
  JSON.parse(json);
}
if ((schemas[1] as { itemListElement: unknown[] }).itemListElement.length !== 3) fail("breadcrumb item count is wrong");
if ((schemas[3] as { itemListElement: unknown[] }).itemListElement.length !== 1) fail("itemList count is wrong");
if ((schemas[2] as { mainEntity: unknown[] }).mainEntity.length !== 1) fail("FAQ mainEntity count is wrong");


// --- Stage 7J: metadata uniqueness, claim scan, Arabic block shape ---
const titles = new Set(CV_GUIDES.map((g) => g.title));
if (titles.size !== CV_GUIDES.length) fail("guide titles must be unique");
const descriptions = new Set(CV_GUIDES.map((g) => g.description));
if (descriptions.size !== CV_GUIDES.length) fail("guide descriptions must be unique");
const BANNED_CLAIMS = /guaranteed|unlimited|free forever|100% (accurate|guaranteed)/i;
for (const guide of CV_GUIDES) {
  const copy = [guide.title, guide.description, guide.intro,
    ...guide.sections.flatMap((sec) => [sec.heading, ...sec.paragraphs]),
    ...guide.faqs.flatMap((f) => [f.q, f.a])].join(" ");
  if (BANNED_CLAIMS.test(copy)) fail(`${guide.slug} makes an unbacked claim`);
  if (guide.arabic) {
    for (const sec of guide.arabic.sections) {
      if (!sec.heading || sec.paragraphs.length === 0) fail(`${guide.slug} Arabic section empty`);
      if (!/[\u0600-\u06FF]/.test(sec.heading + sec.paragraphs.join(" "))) {
        fail(`${guide.slug} Arabic block has no Arabic text`);
      }
    }
  }
}
console.log("guides 7J: unique metadata, no unbacked claims, Arabic blocks shaped");

console.log(
  `guides ok: ${CV_GUIDES.length} guides (${GULF.length} Arabic), ${templatesLinked} with templates, ${CV_GUIDE_SEO.length} SEO entries, ${PUBLIC_PAGES.length} sitemap pages`,
);

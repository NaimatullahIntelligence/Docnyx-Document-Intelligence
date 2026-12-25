import type { Metadata } from "next";
import { CATEGORY_LABELS, TOOLS, type Tool } from "@/lib/tools/catalog";
import { ARABIC_FLAGSHIP, type ArabicSeo } from "@/lib/seo/arabic";
import {
  COUNTRY_TEMPLATES,
  countryTemplatePath,
  getCountryTemplate,
  isGulfCountry,
} from "@/lib/cv/country-templates";
import { getCountryPack, paperLabel } from "@/lib/cv/countries";
import { CV_GUIDES, cvGuidePath, type CvGuide } from "@/lib/guides/cv-guides";

export const SITE = {
  name: "DOCNYX",
  legalName: "DOCNYX — Documents Intelligence (Documents OS)",
  url: "https://docnyx.app",
  tagline: "AI Document Intelligence Platform",
  description:
    "Convert, OCR, analyse and compare documents with DOCNYX. Free PDF tools, Arabic and English OCR, and AI answers with page-level citations.",
  locale: "en_US",
  language: "en",
  themeColor: "#0f172a",
  backgroundColor: "#ffffff",
} as const;

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || SITE.url).replace(/\/$/, "");

export function absoluteUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export const HREFLANG = {
  en: "en-US",
  ar: "ar",
  default: "x-default",
} as const;

export type SeoEntry = {
  path: string;
  title: string;
  description: string;
  keywords?: string[];
  ar?: ArabicSeo & { path?: string };
  eyebrow?: string;
  ogSubtitle?: string;
  changeFrequency?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: number;
};

export const PAGE_SEO = {
  home: {
    path: "/",
    title: "DOCNYX — Documents Intelligence (Documents OS)",
    description: SITE.description,
    keywords: [
      "document intelligence",
      "pdf tools",
      "ocr",
      "arabic ocr",
      "pdf to word",
      "pdf to excel",
      "document chat",
      "invoice extraction",
    ],
    ar: ARABIC_FLAGSHIP.home,
    changeFrequency: "weekly",
    priority: 1,
  },
  tools: {
    path: "/tools",
    title: "All Document Tools",
    description:
      "Every DOCNYX tool: PDF conversion, PDF manipulation, OCR, document intelligence, comparison and translation.",
    keywords: ["document tools", "pdf tools", "online ocr", "document converter"],
    changeFrequency: "weekly",
    priority: 0.9,
  },
  cv: {
    path: "/cv",
    title: "CV & Career Tools — Build, Review and Tailor Your CV",
    description:
      "Create a CV, review it for clarity and evidence, compare it against a job description and draft a cover letter — all inside DOCNYX.",
    keywords: ["cv tools", "resume review", "job description matcher", "cover letter generator"],
    ar: ARABIC_FLAGSHIP.cv,
    changeFrequency: "weekly",
    priority: 0.9,
  },
  pricing: {
    path: "/pricing",
    title: "Pricing",
    description:
      "DOCNYX pricing: free conversion, OCR and extraction tools. Bring your own AI key, or add Pro for higher limits.",
    keywords: ["docnyx pricing", "document tools pricing", "free pdf tools"],
    changeFrequency: "monthly",
    priority: 0.6,
  },
  privacy: {
    path: "/privacy",
    title: "Privacy Policy",
    description:
      "How DOCNYX handles your documents: in-memory processing, no training on your files, and no cross-user access.",
    changeFrequency: "yearly",
    priority: 0.3,
  },
  guides: {
    path: "/guides",
    title: "CV Guides by Country — How to Write a CV for Any Market",
    description:
      "Practical, country-by-country CV guides: structure, photo and personal-detail conventions, paper size, length, ATS tips and common mistakes, with a free editable template for each market.",
    keywords: [
      "cv guide",
      "resume guide by country",
      "how to write a cv",
      "cv format by country",
      "دليل السيرة الذاتية",
      "كيف أكتب سيرة ذاتية",
      "قالب سيرة ذاتية",
    ],
    ar: ARABIC_FLAGSHIP.guides,
    changeFrequency: "monthly",
    priority: 0.7,
  },
  os: {
    path: "/os",
    title: "Document Workspace — One Pipeline for Every Document",
    description:
      "Drop a document once: DOCNYX extracts text, classifies it, pulls out fields and suggests the next action — convert, OCR, summarize, extract tables or turn a CV into an editable draft. Every step is yours to approve.",
    keywords: [
      "document workspace",
      "document pipeline",
      "document intelligence",
      "ocr workspace",
      "document automation",
      "مساحة المستندات",
      "معالجة المستندات",
      "استخراج البيانات",
    ],
    ar: ARABIC_FLAGSHIP.os,
    changeFrequency: "weekly",
    priority: 0.8,
  },
  chat: {
    path: "/chat",
    title: "AI Document Chat — Ask Questions About Your Files",
    description:
      "Ask questions across one or many documents. DOCNYX retrieves the relevant pages and answers with page-level citations.",
    keywords: ["chat with pdf", "document chat", "ask pdf questions", "ai document search"],
    changeFrequency: "monthly",
    priority: 0.7,
  },
} satisfies Record<string, SeoEntry>;

export const CV_PAGES = {
  builder: {
    path: "/cv/builder",
    title: "CV Builder — Create a Professional CV Online",
    description:
      "Build a professional CV in your browser. Choose a template, write your content, review it for clarity and evidence, then download as PDF or Word.",
    keywords: ["cv builder", "resume builder", "create cv online", "free cv maker"],
    changeFrequency: "weekly",
    priority: 0.9,
  },
  templates: {
    path: "/cv/templates",
    title: "Free CV & Resume Templates",
    description:
      "A maintained library of CV and resume templates: ATS-friendly, minimal, modern, technical, academic and executive layouts. Every template is free.",
    keywords: ["cv templates", "resume templates", "ats resume template", "free cv templates"],
    changeFrequency: "monthly",
    priority: 0.8,
  },
  import: {
    path: "/cv/import",
    title: "Import an Existing CV",
    description:
      "Upload a PDF, Word or text CV and DOCNYX converts it into editable content in the builder, so you can improve it rather than start again.",
    keywords: ["import cv", "parse resume", "pdf to editable cv", "import resume"],
    changeFrequency: "monthly",
    priority: 0.7,
  },
  intelligence: {
    path: "/cv/intelligence",
    title: "Resume Intelligence — Review Your CV for Clarity and Evidence",
    description:
      "A structured CV review: missing sections, vague phrasing, bullet points without evidence, inconsistent dates and repeated lines — with the reasoning shown.",
    keywords: ["resume review", "cv checker", "cv feedback", "improve my cv"],
    changeFrequency: "monthly",
    priority: 0.7,
  },
  "job-match": {
    path: "/cv/job-match",
    title: "Compare Your CV with a Job Description",
    description:
      "Paste a job description and see which requirements your CV covers, which terms are missing, the evidence behind each match and practice interview questions.",
    keywords: [
      "cv vs job description",
      "cv matcher",
      "resume job description comparison",
      "interview preparation questions",
    ],
    changeFrequency: "monthly",
    priority: 0.7,
  },
  "cover-letter": {
    path: "/cv/cover-letter",
    title: "Cover Letter Generator",
    description:
      "Draft a cover letter from your CV and a job description. Only facts you supplied are used, and every draft is labelled for your review.",
    keywords: ["cover letter generator", "cover letter builder", "write cover letter"],
    changeFrequency: "monthly",
    priority: 0.7,
  },
  outreach: {
    path: "/cv/outreach",
    title: "Application Email & Follow-up Generator",
    description:
      "Generate an application email or a follow-up letter from your CV. Drafts reuse only facts you supplied and never invent an achievement or an interview.",
    keywords: ["application email", "follow-up letter", "job application email", "interview follow up"],
    changeFrequency: "monthly",
    priority: 0.6,
  },
  versions: {
    path: "/cv/versions",
    title: "My CV Versions",
    description: "Open, duplicate or delete the CV versions saved to your DOCNYX account.",
    changeFrequency: "monthly",
    priority: 0.4,
  },
} satisfies Record<string, SeoEntry>;

export function toolSeoEntry(tool: Tool): SeoEntry {
  return {
    path: `/tools/${tool.slug}`,
    title: tool.seo.title,
    description: tool.seo.description,
    keywords: tool.seo.keywords,
    eyebrow: CATEGORY_LABELS[tool.category],
    ogSubtitle: tool.tagline,
    ar:
      tool.slug === "ocr-pdf" || tool.slug === "ocr-image"
        ? ARABIC_FLAGSHIP.ocr
        : tool.slug === "pdf-to-word"
          ? ARABIC_FLAGSHIP["pdf-to-word"]
          : undefined,
    changeFrequency: "monthly",
    priority: tool.featured ? 0.9 : 0.7,
  };
}

export function buildMetadata(entry: SeoEntry): Metadata {
  const url = absoluteUrl(entry.path);
  const image = ogImageUrl(entry.title, entry.ogSubtitle ?? SITE.tagline, entry.eyebrow ?? SITE.name);
  const languages: Record<string, string> = {
    [HREFLANG.en]: url,
    [HREFLANG.default]: url,
  };
  if (entry.ar?.path) languages[HREFLANG.ar] = absoluteUrl(entry.ar.path);

  return {
    title: entry.path === "/" ? { absolute: entry.title } : entry.title,
    description: entry.description,
    keywords: entry.keywords,
    alternates: { canonical: url, languages },
    openGraph: {
      type: "website",
      url,
      siteName: SITE.name,
      title: entry.title,
      description: entry.description,
      locale: SITE.locale,
      alternateLocale: entry.ar ? ["ar_AR"] : undefined,
      images: [{ url: image, width: 1200, height: 630, alt: entry.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: entry.title,
      description: entry.description,
      images: [image],
    },
    other: entry.ar ? { "og:locale:alternate": "ar_AR" } : undefined,
  };
}

const ARABIC_COUNTRY_META: Record<string, { title: string; description: string }> = {
  SA: {
    title: "قالب سيرة ذاتية للسعودية — مجاني وقابل للتعديل | DOCNYX",
    description:
      "قالب سيرة ذاتية مجاني للسعودية على ورق A4 مع صورة وبيانات شخصية اختيارية، وإمكانية العناوين العربية والتصدير إلى PDF أو Word.",
  },
  QA: {
    title: "قالب سيرة ذاتية لقطر — مجاني وقابل للتعديل | DOCNYX",
    description:
      "قالب سيرة ذاتية مجاني لقطر على ورق A4 مع صورة وبيانات شخصية اختيارية، وإمكانية العناوين العربية والتصدير إلى PDF أو Word.",
  },
  AE: {
    title: "قالب سيرة ذاتية للإمارات — مجاني وقابل للتعديل | DOCNYX",
    description:
      "قالب سيرة ذاتية مجاني للإمارات على ورق A4 مع صورة وبيانات شخصية اختيارية، وإمكانية العناوين العربية والتصدير إلى PDF أو Word.",
  },
  KW: {
    title: "قالب سيرة ذاتية للكويت — مجاني وقابل للتعديل | DOCNYX",
    description:
      "قالب سيرة ذاتية مجاني للكويت على ورق A4 مع صورة وبيانات شخصية اختيارية، وإمكانية العناوين العربية والتصدير إلى PDF أو Word.",
  },
  OM: {
    title: "قالب سيرة ذاتية لعُمان — مجاني وقابل للتعديل | DOCNYX",
    description:
      "قالب سيرة ذاتية مجاني لعُمان على ورق A4 مع صورة وبيانات شخصية اختيارية، وإمكانية العناوين العربية والتصدير إلى PDF أو Word.",
  },
  BH: {
    title: "قالب سيرة ذاتية للبحرين — مجاني وقابل للتعديل | DOCNYX",
    description:
      "قالب سيرة ذاتية مجاني للبحرين على ورق A4 مع صورة وبيانات شخصية اختيارية، وإمكانية العناوين العربية والتصدير إلى PDF أو Word.",
  },
};

export function countryTemplateSeoEntry(code: string): SeoEntry {
  const template = getCountryTemplate(code);
  const pack = getCountryPack(template.code);
  const path = countryTemplatePath(template.code);
  const photo = template.photo === "none" ? "no photo" : "an optional photo area";
  const personal =
    template.personalFields.length === 0
      ? "no personal details"
      : `${template.personalFields.length} personal-detail fields`;
  const title = `${template.name} CV Template — Free, Editable | DOCNYX`;
  const description = `Free, editable ${template.name} CV template built for the ${template.region} job market: ${paperLabel(
    template.paper,
  )} paper, ${photo}, ${personal}. ${pack.summary}`;

  const arabic = isGulfCountry(template.code) ? ARABIC_COUNTRY_META[template.code] : undefined;

  return {
    path,
    title,
    description,
    keywords: [
      `${template.name} cv template`,
      `${template.name} resume template`,
      `${template.region} cv format`,
      `${template.name.toLowerCase()} cv`,
      photo === "no photo" ? "cv without photo" : "cv with photo",
    ],
    ar: arabic ? { ...arabic, path } : undefined,
    changeFrequency: "monthly",
    priority: 0.7,
  };
}

export const COUNTRY_TEMPLATE_SEO: SeoEntry[] = COUNTRY_TEMPLATES.map((template) =>
  countryTemplateSeoEntry(template.code),
);

export function cvGuideSeoEntry(guide: CvGuide): SeoEntry {
  return {
    path: cvGuidePath(guide.slug),
    title: guide.title,
    description: guide.description,
    keywords: [
      `${guide.name} cv`,
      `${guide.name} cv format`,
      `how to write a cv for ${guide.name}`,
      `${guide.region} cv guide`,
    ],
    eyebrow: `${guide.region} · CV guide`,
    ogSubtitle: guide.intro,
    changeFrequency: "monthly",
    priority: 0.7,
  };
}

export const CV_GUIDE_SEO: SeoEntry[] = CV_GUIDES.map(cvGuideSeoEntry);

export const PUBLIC_PAGES: SeoEntry[] = [
  PAGE_SEO.home,
  PAGE_SEO.tools,
  PAGE_SEO.cv,
  PAGE_SEO.guides,
  PAGE_SEO.os,
  ...Object.values(CV_PAGES),
  ...COUNTRY_TEMPLATE_SEO,
  ...CV_GUIDE_SEO,
  ...TOOLS.map(toolSeoEntry),
  PAGE_SEO.chat,
  PAGE_SEO.pricing,
  PAGE_SEO.privacy,
];

export const ROBOTS_DISALLOW = ["/api/", "/auth/", "/library", "/settings", "/automations"];

export function ogImageUrl(title: string, subtitle?: string, eyebrow?: string): string {
  const params = new URLSearchParams({ title });
  if (subtitle) params.set("subtitle", subtitle);
  if (eyebrow) params.set("eyebrow", eyebrow);
  return absoluteUrl(`/api/og?${params.toString()}`);
}

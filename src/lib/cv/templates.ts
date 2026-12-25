export type CvTemplateCategory = "ats" | "minimal" | "modern" | "technical" | "academic" | "executive" | "creative";

import type { CvSectionKind, PersonalFieldKey } from "./model";

export type PhotoPlacement = "none" | "left" | "right";

export type CvTemplate = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  category: CvTemplateCategory;
  /** "single" = one column, "two" = contact sidebar + main column */
  layout: "single" | "two";
  accent: string;
  headingCase: "none" | "upper" | "title";
  headingRule: boolean;
  fontSize: number;
  /** Skills rendered as one comma list rather than grouped rows */
  flatSkills: boolean;
  tags: string[];
  /** Set when this entry is a country-specific template (`country-XX`). */
  countryCode?: string;
  photo?: PhotoPlacement;
  photoWidthMm?: number;
  personalFields?: PersonalFieldKey[];
  sectionOrder?: CvSectionKind[];
  headings?: Partial<Record<CvSectionKind, string>>;
  headingsAr?: Partial<Record<CvSectionKind, string>>;
  lengthGuidance?: string;
  atsNote?: string;
  baseTemplateId?: string;
};

export const CV_TEMPLATE_CATEGORIES: { id: CvTemplateCategory; label: string }[] = [
  { id: "ats", label: "ATS-friendly" },
  { id: "minimal", label: "Minimal" },
  { id: "modern", label: "Modern" },
  { id: "technical", label: "Technical" },
  { id: "academic", label: "Academic" },
  { id: "executive", label: "Executive" },
  { id: "creative", label: "Creative" },
];

/**
 * Arabic section headings (Stage 8M). Same data previously
 * only wired to Gulf country templates; now every generic
 * template carries them so the Arabic-headings toggle works
 * on any layout. No new Arabic copy invented.
 */
export const ARABIC_HEADINGS: Record<CvSectionKind, string> = {
  objective: "الهدف المهني",
  summary: "الملخص المهني",
  experience: "الخبرة العملية",
  responsibilities: "الأدوار والمسؤوليات",
  education: "التعليم",
  skills: "المهارات",
  computerSkills: "مهارات الحاسوب",
  technicalSkills: "المهارات التقنية",
  skillsCompetencies: "المهارات والكفاءات",
  projects: "المشاريع",
  certifications: "الشهادات",
  languages: "اللغات",
  awards: "الجوائز",
  declaration: "إقرار",
};

const RAW_CV_TEMPLATES: CvTemplate[] = [
  {
    id: "modern-single",
    name: "Modern Single Column",
    tagline: "Clean, recruiter-friendly, one page",
    description:
      "A single-column layout with generous spacing and a light rule under each heading. Works for most industries and stays readable when parsed by an applicant tracking system.",
    category: "ats",
    layout: "single",
    accent: "#2563eb",
    headingCase: "upper",
    headingRule: true,
    fontSize: 10.5,
    flatSkills: false,
    tags: ["one page", "recruiter friendly", "entry level"],
  },
  {
    id: "ats-plain",
    name: "ATS Plain",
    tagline: "Maximum machine readability",
    description:
      "No sidebars, no colour blocks, no icons. Every line is plain text in a single column, which is the safest choice when you do not know how an employer's software parses a file.",
    category: "ats",
    layout: "single",
    accent: "#111827",
    headingCase: "none",
    headingRule: false,
    fontSize: 11,
    flatSkills: true,
    tags: ["single column", "no graphics", "any country"],
  },
  {
    id: "minimal-lines",
    name: "Minimal Lines",
    tagline: "Typography only, no decoration",
    description:
      "Typography carries the whole document. Hairline rules separate sections, spacing does the rest. A good match for design, editorial and research roles.",
    category: "minimal",
    layout: "single",
    accent: "#0f172a",
    headingCase: "upper",
    headingRule: true,
    fontSize: 10.5,
    flatSkills: true,
    tags: ["minimal", "editorial", "research"],
  },
  {
    id: "sidebar-classic",
    name: "Sidebar Classic",
    tagline: "Contact column beside experience",
    description:
      "A narrow left column holds contact details, skills and languages while the main column carries experience and education. Familiar in most Western markets.",
    category: "modern",
    layout: "two",
    accent: "#1d4ed8",
    headingCase: "upper",
    headingRule: false,
    fontSize: 10.5,
    flatSkills: false,
    tags: ["two column", "classic", "commercial"],
  },
  {
    id: "sidebar-band",
    name: "Sidebar Band",
    tagline: "Coloured band with strong hierarchy",
    description:
      "A full-height accent band on the left edge holds the contact block and skill groups. Distinctive without being decorative.",
    category: "modern",
    layout: "two",
    accent: "#0f766e",
    headingCase: "upper",
    headingRule: true,
    fontSize: 10.5,
    flatSkills: false,
    tags: ["two column", "colour band", "design"],
  },
  {
    id: "technical-dense",
    name: "Technical Dense",
    tagline: "More content, compact spacing",
    description:
      "Tighter leading and smaller body size fit more of an engineering history onto two pages while staying legible. Skills are grouped by domain.",
    category: "technical",
    layout: "single",
    accent: "#7c3aed",
    headingCase: "title",
    headingRule: true,
    fontSize: 10,
    flatSkills: false,
    tags: ["two pages", "engineering", "dense"],
  },
  {
    id: "academic-list",
    name: "Academic List",
    tagline: "Publications-forward structure",
    description:
      "A plain numbered structure that gives education, publications and research output their own sections. Suits academic and research applications.",
    category: "academic",
    layout: "single",
    accent: "#b45309",
    headingCase: "title",
    headingRule: false,
    fontSize: 11,
    flatSkills: true,
    tags: ["academic", "research", "publications"],
  },
  {
    id: "executive-header",
    name: "Executive Header",
    tagline: "Wide banner for senior profiles",
    description:
      "A full-width header band carries the name and headline, with a summary beneath it and the rest of the CV in a single column. Suits director and head-of-function roles.",
    category: "executive",
    layout: "single",
    accent: "#111827",
    headingCase: "upper",
    headingRule: true,
    fontSize: 11,
    flatSkills: false,
    tags: ["senior", "leadership", "one page"],
  },
  {
    id: "creative-split",
    name: "Creative Split",
    tagline: "Asymmetric column split",
    description:
      "A wider left column for narrative content and a narrow right column for skills and links. Suits portfolio-driven creative roles.",
    category: "creative",
    layout: "two",
    accent: "#be123c",
    headingCase: "title",
    headingRule: false,
    fontSize: 10.5,
    flatSkills: true,
    tags: ["portfolio", "creative", "asymmetric"],
  },
];

export const CV_TEMPLATES: CvTemplate[] = RAW_CV_TEMPLATES.map((template) => ({
  ...template,
  headingsAr: template.headingsAr ?? ARABIC_HEADINGS,
}));

export const CV_TEMPLATES_BY_ID = new Map(CV_TEMPLATES.map((template) => [template.id, template]));

export function getCvTemplate(id: string): CvTemplate {
  return CV_TEMPLATES_BY_ID.get(id) ?? CV_TEMPLATES[0];
}

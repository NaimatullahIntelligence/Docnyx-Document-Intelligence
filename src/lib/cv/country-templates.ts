/**
 * Per-country CV templates.
 *
 * Each country template is a thin configuration layer over one of the generic
 * layouts in `templates.ts`. The render and export engines already read a
 * `CvTemplate`, so a country template is exposed as a synthetic template with an
 * id of the form `country-XX`. That keeps one engine and no hand-coded layouts.
 *
 * Conventions here are guidance, not law. Photo and personal-detail defaults
 * describe what local recruiters usually expect; the candidate can turn any of
 * them off in the builder.
 */

import {
  getCountryPack,
  paperLabel,
  type PaperSize,
} from "./countries";
import {
  ARABIC_HEADINGS,
  getCvTemplate,
  type CvTemplate,
  type CvTemplateCategory,
  type PhotoPlacement,
} from "./templates";
import {
  type CvCertificationItem,
  type CvDocument,
  type CvEducationItem,
  type CvExperienceItem,
  type CvLanguageItem,
  type CvPersonalDetails,
  type CvSection,
  type CvSectionKind,
  type CvSkillGroup,
  type PersonalFieldKey,
} from "./model";

export type CountryTemplate = {
  code: string;
  templateId: string;
  name: string;
  region: string;
  paper: PaperSize;
  baseTemplateId: string;
  layout: "single" | "two";
  accent: string;
  headingCase: "none" | "upper" | "title";
  headingRule: boolean;
  fontSize: number;
  flatSkills: boolean;
  photo: PhotoPlacement;
  photoWidthMm: number;
  personalFields: PersonalFieldKey[];
  sectionOrder: CvSectionKind[];
  headings: Partial<Record<CvSectionKind, string>>;
  headingsAr?: Partial<Record<CvSectionKind, string>>;
  lengthGuidance: string;
  atsNote: string;
  tags: string[];
};

export const BASE_HEADINGS: Record<CvSectionKind, string> = {
  objective: "Career Objective",
  summary: "Professional summary",
  experience: "Work experience",
  responsibilities: "Roles & Responsibilities",
  education: "Education",
  skills: "Skills",
  computerSkills: "Computer Skills",
  technicalSkills: "Technical Skills",
  skillsCompetencies: "Skills & Competencies",
  projects: "Projects",
  certifications: "Certifications",
  languages: "Languages",
  awards: "Awards",
  declaration: "Declaration",
};

export { ARABIC_HEADINGS };

export const ARABIC_PERSONAL_HEADING = "البيانات الشخصية";

const ORDER = {
  standard: ["objective", "summary", "experience", "responsibilities", "education", "skills", "computerSkills", "technicalSkills", "skillsCompetencies", "projects", "certifications", "languages", "awards", "declaration"],
  us: ["objective", "summary", "experience", "responsibilities", "skills", "computerSkills", "technicalSkills", "skillsCompetencies", "education", "certifications", "projects", "languages", "awards", "declaration"],
  gulf: ["objective", "summary", "experience", "responsibilities", "education", "skills", "computerSkills", "technicalSkills", "skillsCompetencies", "languages", "certifications", "projects", "awards", "declaration"],
  southAsia: ["objective", "summary", "experience", "responsibilities", "education", "skills", "computerSkills", "technicalSkills", "skillsCompetencies", "projects", "certifications", "languages", "awards", "declaration"],
  sea: ["objective", "summary", "experience", "responsibilities", "education", "skills", "computerSkills", "technicalSkills", "skillsCompetencies", "certifications", "projects", "languages", "awards", "declaration"],
  africa: ["objective", "summary", "experience", "responsibilities", "education", "skills", "computerSkills", "technicalSkills", "skillsCompetencies", "certifications", "languages", "projects", "awards", "declaration"],
  mena: ["objective", "summary", "experience", "responsibilities", "education", "skills", "computerSkills", "technicalSkills", "skillsCompetencies", "languages", "certifications", "projects", "awards", "declaration"],
  europe: ["objective", "summary", "experience", "responsibilities", "education", "skills", "computerSkills", "technicalSkills", "skillsCompetencies", "languages", "certifications", "projects", "awards", "declaration"],
} satisfies Record<string, CvSectionKind[]>;

const GULF_CODES = new Set(["SA", "QA", "AE", "KW", "OM", "BH"]);

type CountryInput = {
  code: string;
  baseTemplateId: string;
  accent: string;
  photo?: PhotoPlacement;
  photoWidthMm?: number;
  personalFields?: PersonalFieldKey[];
  order?: CvSectionKind[];
  headings?: Partial<Record<CvSectionKind, string>>;
  arabicHeadings?: boolean;
  lengthGuidance: string;
  atsNote: string;
  extraTags?: string[];
};

const PERSONAL = {
  gulf: ["dateOfBirth", "nationality", "maritalStatus", "visaStatus", "drivingLicence"] as PersonalFieldKey[],
  saudi: [
    "dateOfBirth",
    "nationality",
    "maritalStatus",
    "visaStatus",
    "iqamaStatus",
    "iqamaNumber",
    "location",
    "drivingLicence",
  ] as PersonalFieldKey[],
  southAsia: ["dateOfBirth", "nationality", "maritalStatus"] as PersonalFieldKey[],
  mena: ["dateOfBirth", "nationality", "maritalStatus"] as PersonalFieldKey[],
  europePhoto: ["dateOfBirth", "nationality", "maritalStatus"] as PersonalFieldKey[],
};

const INPUTS: CountryInput[] = [
  {
    code: "INT",
    baseTemplateId: "modern-single",
    accent: "#0f172a",
    photo: "none",
    personalFields: [],
    order: ORDER.standard,
    lengthGuidance: "One to two pages, ATS-friendly.",
    atsNote: "A neutral layout with standard headings that parses cleanly.",
    extraTags: ["neutral", "ats"],
  },
  {
    code: "US",
    baseTemplateId: "ats-plain",
    accent: "#1d4ed8",
    photo: "none",
    personalFields: [],
    order: ORDER.us,
    headings: { summary: "Summary", experience: "Experience" },
    lengthGuidance: "One page early in your career; two pages with substantial experience.",
    atsNote: "Single column, standard headings and no photo or personal details.",
    extraTags: ["ats", "one page"],
  },
  {
    code: "CA",
    baseTemplateId: "ats-plain",
    accent: "#1d4ed8",
    photo: "none",
    personalFields: [],
    order: ORDER.us,
    headings: { summary: "Professional summary", experience: "Experience" },
    lengthGuidance: "One to two pages; keep it concise and keyword-friendly.",
    atsNote: "Plain single column with standard headings.",
    extraTags: ["ats"],
  },
  {
    code: "GB",
    baseTemplateId: "modern-single",
    accent: "#4338ca",
    photo: "none",
    personalFields: [],
    order: ORDER.standard,
    headings: { summary: "Personal statement", experience: "Work experience" },
    lengthGuidance: "Two pages is normal.",
    atsNote: "A short personal statement above your experience is widely expected.",
    extraTags: ["personal statement"],
  },
  {
    code: "DE",
    baseTemplateId: "modern-single",
    accent: "#0f766e",
    photo: "right",
    photoWidthMm: 30,
    personalFields: PERSONAL.europePhoto,
    order: ORDER.europe,
    headings: { summary: "Profile", experience: "Professional experience" },
    lengthGuidance: "One to two pages; concise and factual.",
    atsNote: "Keep personal details clearly labelled; avoid graphics-heavy layouts.",
    extraTags: ["photo", "personal details"],
  },
  {
    code: "FR",
    baseTemplateId: "minimal-lines",
    accent: "#b91c1c",
    photo: "right",
    photoWidthMm: 28,
    personalFields: [],
    order: ORDER.europe,
    headings: { summary: "Profil", experience: "Expérience professionnelle" },
    lengthGuidance: "One page is common early in a career.",
    atsNote: "A short headline describing your target role helps.",
    extraTags: ["photo"],
  },
  {
    code: "ES",
    baseTemplateId: "modern-single",
    accent: "#b45309",
    photo: "right",
    photoWidthMm: 28,
    personalFields: [],
    order: ORDER.europe,
    lengthGuidance: "One or two pages; list language levels explicitly.",
    atsNote: "Standard headings parse reliably.",
    extraTags: ["photo"],
  },
  {
    code: "IT",
    baseTemplateId: "minimal-lines",
    accent: "#b45309",
    photo: "right",
    photoWidthMm: 28,
    personalFields: [],
    order: ORDER.europe,
    lengthGuidance: "One to two pages; state language proficiency clearly.",
    atsNote: "Keep the structure simple and text selectable.",
    extraTags: ["photo"],
  },
  {
    code: "NL",
    baseTemplateId: "ats-plain",
    accent: "#1d4ed8",
    photo: "none",
    personalFields: [],
    order: ORDER.europe,
    lengthGuidance: "Concise and factual; one to two pages.",
    atsNote: "Emphasise results and motivation; keep a plain structure.",
    extraTags: ["ats"],
  },
  {
    code: "BR",
    baseTemplateId: "modern-single",
    accent: "#15803d",
    photo: "right",
    photoWidthMm: 28,
    personalFields: [],
    order: ORDER.standard,
    headings: { summary: "Resumo profissional", experience: "Experiência profissional" },
    lengthGuidance: "One to two pages; a short objective is common.",
    atsNote: "Keep the layout simple and text selectable.",
    extraTags: ["photo"],
  },
  {
    code: "JP",
    baseTemplateId: "minimal-lines",
    accent: "#334155",
    photo: "right",
    photoWidthMm: 30,
    personalFields: PERSONAL.europePhoto,
    order: ORDER.standard,
    lengthGuidance: "Check whether the employer asked for a rirekisho or a work-history CV.",
    atsNote: "A Japanese-language version is often expected.",
    extraTags: ["photo", "personal details"],
  },
  {
    code: "AE",
    baseTemplateId: "modern-single",
    accent: "#0d9488",
    photo: "right",
    photoWidthMm: 30,
    personalFields: PERSONAL.gulf,
    order: ORDER.gulf,
    arabicHeadings: true,
    lengthGuidance: "One to two pages; state visa status and notice period.",
    atsNote: "Photo and personal details are usually read by recruiters; keep text selectable.",
    extraTags: ["photo", "personal details", "Arabic headings"],
  },
  {
    code: "SA",
    baseTemplateId: "modern-single",
    accent: "#0f766e",
    photo: "right",
    photoWidthMm: 30,
    personalFields: PERSONAL.saudi,
    order: ORDER.gulf,
    headings: {
      objective: "Career Objective",
      education: "Academic Qualification",
      experience: "Professional Experience",
      responsibilities: "Roles and Responsibilities",
    },
    arabicHeadings: true,
    lengthGuidance: "One to two pages; state your iqama/visa status if you are not a national.",
    atsNote: "Arabic and English versions are often useful; keep text selectable.",
    extraTags: ["photo", "personal details", "Arabic headings", "iqama"],
  },
  {
    code: "QA",
    baseTemplateId: "modern-single",
    accent: "#0d9488",
    photo: "right",
    photoWidthMm: 30,
    personalFields: PERSONAL.gulf,
    order: ORDER.gulf,
    arabicHeadings: true,
    lengthGuidance: "One to two pages; state visa/sponsorship status.",
    atsNote: "Photo and personal details are customary; keep text selectable.",
    extraTags: ["photo", "personal details", "Arabic headings"],
  },
  {
    code: "KW",
    baseTemplateId: "modern-single",
    accent: "#0d9488",
    photo: "right",
    photoWidthMm: 30,
    personalFields: PERSONAL.gulf,
    order: ORDER.gulf,
    arabicHeadings: true,
    lengthGuidance: "One to two pages; mention residency status and notice period.",
    atsNote: "A photo is customary but optional.",
    extraTags: ["photo", "personal details", "Arabic headings"],
  },
  {
    code: "OM",
    baseTemplateId: "modern-single",
    accent: "#0d9488",
    photo: "right",
    photoWidthMm: 30,
    personalFields: PERSONAL.gulf,
    order: ORDER.gulf,
    arabicHeadings: true,
    lengthGuidance: "One to two pages; Arabic and English versions are often useful.",
    atsNote: "State nationality and visa status clearly.",
    extraTags: ["photo", "personal details", "Arabic headings"],
  },
  {
    code: "BH",
    baseTemplateId: "modern-single",
    accent: "#0d9488",
    photo: "right",
    photoWidthMm: 30,
    personalFields: PERSONAL.gulf,
    order: ORDER.gulf,
    arabicHeadings: true,
    lengthGuidance: "One to two pages; mention sponsorship status.",
    atsNote: "Keep text selectable; recruiters usually read the photo and details.",
    extraTags: ["photo", "personal details", "Arabic headings"],
  },
  {
    code: "PK",
    baseTemplateId: "modern-single",
    accent: "#7c3aed",
    photo: "right",
    photoWidthMm: 28,
    personalFields: PERSONAL.southAsia,
    order: ORDER.southAsia,
    lengthGuidance: "One to two pages; lead with relevant skills and results.",
    atsNote: "Standard headings and a single column parse reliably.",
    extraTags: ["photo", "personal details"],
  },
  {
    code: "IN",
    baseTemplateId: "modern-single",
    accent: "#7c3aed",
    photo: "right",
    photoWidthMm: 28,
    personalFields: PERSONAL.southAsia,
    order: ORDER.southAsia,
    headings: { summary: "Career objective", skills: "Technical skills" },
    lengthGuidance: "Two pages are common; a skills section near the top helps.",
    atsNote: "Keyword-friendly headings help with screening.",
    extraTags: ["photo", "personal details"],
  },
  {
    code: "BD",
    baseTemplateId: "modern-single",
    accent: "#7c3aed",
    photo: "right",
    photoWidthMm: 28,
    personalFields: PERSONAL.southAsia,
    order: ORDER.southAsia,
    lengthGuidance: "One to two pages; list degree, institution and result.",
    atsNote: "Keep the structure simple and text selectable.",
    extraTags: ["photo", "personal details"],
  },
  {
    code: "NP",
    baseTemplateId: "modern-single",
    accent: "#7c3aed",
    photo: "right",
    photoWidthMm: 28,
    personalFields: PERSONAL.southAsia,
    order: ORDER.southAsia,
    lengthGuidance: "One to two pages; list qualifications clearly.",
    atsNote: "Standard headings parse reliably.",
    extraTags: ["photo", "personal details"],
  },
  {
    code: "LK",
    baseTemplateId: "modern-single",
    accent: "#7c3aed",
    photo: "right",
    photoWidthMm: 28,
    personalFields: PERSONAL.southAsia,
    order: ORDER.southAsia,
    lengthGuidance: "Two pages are common; include referees or say they are available on request.",
    atsNote: "Keep the layout simple and text selectable.",
    extraTags: ["photo", "personal details"],
  },
  {
    code: "PH",
    baseTemplateId: "modern-single",
    accent: "#0e7490",
    photo: "right",
    photoWidthMm: 28,
    personalFields: PERSONAL.southAsia,
    order: ORDER.sea,
    headings: { summary: "Career objective" },
    lengthGuidance: "One to two pages; a short objective is common.",
    atsNote: "Standard headings and a single column parse reliably.",
    extraTags: ["photo", "personal details"],
  },
  {
    code: "MY",
    baseTemplateId: "sidebar-classic",
    accent: "#0e7490",
    photo: "right",
    photoWidthMm: 28,
    personalFields: PERSONAL.southAsia,
    order: ORDER.sea,
    lengthGuidance: "One to two pages; state languages and work-authorisation status.",
    atsNote: "Keep contact details in plain text.",
    extraTags: ["photo", "personal details"],
  },
  {
    code: "SG",
    baseTemplateId: "ats-plain",
    accent: "#0e7490",
    photo: "none",
    personalFields: [],
    order: ORDER.sea,
    headings: { summary: "Profile", experience: "Experience" },
    lengthGuidance: "Two pages are normal for experienced candidates.",
    atsNote: "Concise, achievement-focused and plain for ATS parsing.",
    extraTags: ["ats"],
  },
  {
    code: "ID",
    baseTemplateId: "modern-single",
    accent: "#0e7490",
    photo: "right",
    photoWidthMm: 28,
    personalFields: PERSONAL.southAsia,
    order: ORDER.sea,
    headings: { summary: "Ringkasan profesional", experience: "Pengalaman kerja" },
    lengthGuidance: "One to two pages; a short personal summary is common.",
    atsNote: "Keep text selectable for screening software.",
    extraTags: ["photo", "personal details"],
  },
  {
    code: "EG",
    baseTemplateId: "modern-single",
    accent: "#b45309",
    photo: "right",
    photoWidthMm: 28,
    personalFields: PERSONAL.mena,
    order: ORDER.mena,
    arabicHeadings: true,
    lengthGuidance: "One to two pages; Arabic and English versions are often useful.",
    atsNote: "Keep personal details clearly labelled.",
    extraTags: ["photo", "personal details", "Arabic headings"],
  },
  {
    code: "JO",
    baseTemplateId: "modern-single",
    accent: "#b45309",
    photo: "right",
    photoWidthMm: 28,
    personalFields: PERSONAL.mena,
    order: ORDER.mena,
    arabicHeadings: true,
    lengthGuidance: "One to two pages; state languages and their levels.",
    atsNote: "Standard headings parse reliably.",
    extraTags: ["photo", "personal details", "Arabic headings"],
  },
  {
    code: "TR",
    baseTemplateId: "modern-single",
    accent: "#b45309",
    photo: "right",
    photoWidthMm: 28,
    personalFields: PERSONAL.mena,
    order: ORDER.mena,
    headings: { summary: "Profesyonel özet", experience: "İş deneyimi" },
    lengthGuidance: "One to two pages; state military-service status where it applies.",
    atsNote: "Keep the structure simple and text selectable.",
    extraTags: ["photo", "personal details"],
  },
  {
    code: "ZA",
    baseTemplateId: "modern-single",
    accent: "#15803d",
    photo: "right",
    photoWidthMm: 28,
    personalFields: [],
    order: ORDER.africa,
    lengthGuidance: "Two pages are common; list matric and tertiary qualifications clearly.",
    atsNote: "Keep the layout simple and text selectable.",
    extraTags: ["photo"],
  },
  {
    code: "NG",
    baseTemplateId: "modern-single",
    accent: "#15803d",
    photo: "right",
    photoWidthMm: 28,
    personalFields: PERSONAL.southAsia,
    order: ORDER.africa,
    lengthGuidance: "Two pages are common; list NYSC status and qualifications.",
    atsNote: "Standard headings parse reliably.",
    extraTags: ["photo", "personal details"],
  },
  {
    code: "KE",
    baseTemplateId: "modern-single",
    accent: "#15803d",
    photo: "right",
    photoWidthMm: 28,
    personalFields: PERSONAL.southAsia,
    order: ORDER.africa,
    lengthGuidance: "Two pages are common; include referees or say they are available on request.",
    atsNote: "Keep the layout simple and text selectable.",
    extraTags: ["photo", "personal details"],
  },
  {
    code: "AU",
    baseTemplateId: "modern-single",
    accent: "#1d4ed8",
    photo: "none",
    personalFields: [],
    order: ORDER.standard,
    headings: { summary: "Career summary", experience: "Employment history" },
    lengthGuidance: "Two pages are usual; include work rights or visa status where relevant.",
    atsNote: "Emphasise demonstrated results; keep a plain structure.",
    extraTags: ["ats"],
  },
];

function build(input: CountryInput): CountryTemplate {
  const pack = getCountryPack(input.code);
  const base = getCvTemplate(input.baseTemplateId);
  const headings: Partial<Record<CvSectionKind, string>> = { ...BASE_HEADINGS, ...(input.headings ?? {}) };
  const photo = input.photo ?? "none";
  const personalFields = input.personalFields ?? [];
  const sectionOrder = input.order ?? ORDER.standard;

  const tags = [
    pack.region,
    paperLabel(pack.paper),
    photo === "none" ? "No photo" : "Photo",
    personalFields.length === 0 ? "No personal details" : `${personalFields.length} personal fields`,
    ...(input.extraTags ?? []),
  ];

  return {
    code: input.code,
    templateId: `country-${input.code}`,
    name: pack.name,
    region: pack.region,
    paper: pack.paper,
    baseTemplateId: input.baseTemplateId,
    layout: base.layout,
    accent: input.accent,
    headingCase: base.headingCase,
    headingRule: base.headingRule,
    fontSize: base.fontSize,
    flatSkills: base.flatSkills,
    photo,
    photoWidthMm: photo === "none" ? 0 : (input.photoWidthMm ?? 28),
    personalFields,
    sectionOrder,
    headings,
    headingsAr: input.arabicHeadings ? { ...BASE_HEADINGS, ...ARABIC_HEADINGS } : undefined,
    lengthGuidance: input.lengthGuidance,
    atsNote: input.atsNote,
    tags,
  };
}

export const COUNTRY_TEMPLATES: CountryTemplate[] = INPUTS.map(build);

const TEMPLATE_BY_CODE = new Map(COUNTRY_TEMPLATES.map((template) => [template.code.toUpperCase(), template]));

export const DEFAULT_COUNTRY_TEMPLATE_CODE = "INT";

export function getCountryTemplate(code?: string): CountryTemplate {
  if (!code) return TEMPLATE_BY_CODE.get(DEFAULT_COUNTRY_TEMPLATE_CODE)!;
  return TEMPLATE_BY_CODE.get(code.toUpperCase()) ?? TEMPLATE_BY_CODE.get(DEFAULT_COUNTRY_TEMPLATE_CODE)!;
}

export function hasCountryTemplate(code?: string): boolean {
  return Boolean(code && TEMPLATE_BY_CODE.has(code.toUpperCase()));
}

export function isGulfCountry(code?: string): boolean {
  return Boolean(code && GULF_CODES.has(code.toUpperCase()));
}

export function countryTemplateId(code: string): string {
  return `country-${code.toUpperCase()}`;
}

function countryTemplateToCvTemplate(template: CountryTemplate): CvTemplate {
  const base = getCvTemplate(template.baseTemplateId);
  const photoText = template.photo === "none" ? "no photo" : `photo (${template.photoWidthMm}mm, ${template.photo})`;
  const personalText = template.personalFields.length
    ? `${template.personalFields.length} personal-detail fields`
    : "no personal details";
  return {
    ...base,
    id: template.templateId,
    name: `${template.name} CV template`,
    tagline: `${template.region} · ${paperLabel(template.paper)} · ${photoText}`,
    description: `A ${template.name} CV layout on ${paperLabel(template.paper)} with ${photoText} and ${personalText}. ${template.lengthGuidance}`,
    category: base.category as CvTemplateCategory,
    layout: template.layout,
    accent: template.accent,
    headingCase: template.headingCase,
    headingRule: template.headingRule,
    fontSize: template.fontSize,
    flatSkills: template.flatSkills,
    tags: template.tags,
    countryCode: template.code,
    photo: template.photo,
    photoWidthMm: template.photoWidthMm,
    personalFields: template.personalFields,
    sectionOrder: template.sectionOrder,
    headings: template.headings,
    headingsAr: template.headingsAr ?? base.headingsAr,
    lengthGuidance: template.lengthGuidance,
    atsNote: template.atsNote,
    baseTemplateId: template.baseTemplateId,
  };
}

export const COUNTRY_CV_TEMPLATES: CvTemplate[] = COUNTRY_TEMPLATES.map(countryTemplateToCvTemplate);

const CV_TEMPLATE_BY_ID = new Map(COUNTRY_CV_TEMPLATES.map((template) => [template.id, template]));

/** Resolves a generic template id or a `country-XX` id. */
export function resolveTemplate(id: string): CvTemplate {
  return CV_TEMPLATE_BY_ID.get(id) ?? getCvTemplate(id);
}

export function isCountryTemplateId(id: string): boolean {
  return CV_TEMPLATE_BY_ID.has(id);
}

/** Arabic (or English) heading for a section, when a country template provides one. */
export function headingFor(
  template: CvTemplate,
  kind: CvSectionKind | undefined,
  language: "en" | "ar" | undefined,
  fallback: string,
): string {
  if (!kind) return fallback;
  if (language === "ar" && template.headingsAr?.[kind]) return template.headingsAr[kind]!;
  return template.headings?.[kind] ?? fallback;
}

function reorderSections(sections: CvSection[], order: CvSectionKind[]): CvSection[] {
  const byKind = new Map(sections.map((section) => [section.kind, section]));
  const ordered: CvSection[] = [];
  for (const kind of order) {
    const section = byKind.get(kind);
    if (section) {
      ordered.push({ ...section, visible: true });
      byKind.delete(kind);
    } else {
      // Older drafts may lack a section kind entirely (e.g. projects):
      // applying a country template must add it, not hide that content.
      ordered.push({ id: crypto.randomUUID(), kind, title: BASE_HEADINGS[kind], visible: true });
    }
  }
  for (const section of sections) {
    if (byKind.has(section.kind)) ordered.push(section);
  }
  return ordered;
}

/**
 * Applies a country template to a CV: sets the template id, reorders and retitles
 * the sections, and resets the personal-detail defaults. Content is preserved.
 */
export function applyCountryToCv(
  cv: CvDocument,
  code: string,
  options?: { headingLanguage?: "en" | "ar" },
): CvDocument {
  const template = getCountryTemplate(code);
  const language = options?.headingLanguage ?? "en";
  const headings = template.headings;
  const sections = reorderSections(cv.sections, template.sectionOrder).map((section) => ({
    ...section,
    title: headings[section.kind] ?? BASE_HEADINGS[section.kind],
  }));
  return {
    ...cv,
    country: template.code,
    templateId: template.templateId,
    sections,
    personalFields: [...template.personalFields],
    headingLanguage: language === "ar" && template.headingsAr ? "ar" : "en",
  };
}

export function createEmptyCvForCountry(code: string): CvDocument {
  const template = getCountryTemplate(code);
  return applyCountryToCv(
    {
      id: crypto.randomUUID(),
      name: `${template.name} CV`,
      templateId: template.templateId,
      country: template.code,
      contact: { fullName: "" },
      personalDetails: {},
      summary: "",
      sections: [
        { id: crypto.randomUUID(), kind: "summary", title: BASE_HEADINGS.summary, visible: true },
        { id: crypto.randomUUID(), kind: "experience", title: BASE_HEADINGS.experience, visible: true },
        { id: crypto.randomUUID(), kind: "responsibilities", title: BASE_HEADINGS.responsibilities, visible: true },
        { id: crypto.randomUUID(), kind: "education", title: BASE_HEADINGS.education, visible: true },
        { id: crypto.randomUUID(), kind: "skills", title: BASE_HEADINGS.skills, visible: true },
        { id: crypto.randomUUID(), kind: "projects", title: BASE_HEADINGS.projects, visible: true },
        { id: crypto.randomUUID(), kind: "certifications", title: BASE_HEADINGS.certifications, visible: true },
        { id: crypto.randomUUID(), kind: "languages", title: BASE_HEADINGS.languages, visible: true },
        { id: crypto.randomUUID(), kind: "awards", title: BASE_HEADINGS.awards, visible: true },
      ],
      experience: [],
      responsibilities: [],
      education: [],
      skills: [],
      projects: [],
      languages: [],
      certifications: [],
      awards: [],
    },
    template.code,
  );
}

// ---------------------------------------------------------------------------
// Sample data (synthetic, clearly sample)
// ---------------------------------------------------------------------------

type SampleProfile = {
  fullName: string;
  title: string;
  email: string;
  phone: string;
  website?: string;
  linkedin?: string;
  personal: CvPersonalDetails;
  summary: string;
  experience: Omit<CvExperienceItem, "id">[];
  education: Omit<CvEducationItem, "id">[];
  skills: Omit<CvSkillGroup, "id">[];
  languages: Omit<CvLanguageItem, "id">[];
  certifications?: Omit<CvCertificationItem, "id">[];
};

const NATIONALITY: Record<string, string> = {
  INT: "—",
  US: "American",
  CA: "Canadian",
  GB: "British",
  DE: "German",
  FR: "French",
  ES: "Spanish",
  IT: "Italian",
  NL: "Dutch",
  BR: "Brazilian",
  JP: "Japanese",
  AE: "Emirati",
  SA: "Saudi",
  QA: "Qatari",
  KW: "Kuwaiti",
  OM: "Omani",
  BH: "Bahraini",
  PK: "Pakistani",
  IN: "Indian",
  BD: "Bangladeshi",
  NP: "Nepali",
  LK: "Sri Lankan",
  PH: "Filipino",
  MY: "Malaysian",
  SG: "Singaporean",
  ID: "Indonesian",
  EG: "Egyptian",
  JO: "Jordanian",
  TR: "Turkish",
  ZA: "South African",
  NG: "Nigerian",
  KE: "Kenyan",
  AU: "Australian",
};

const LOCATION: Record<string, string> = {
  INT: "Remote",
  US: "New York, United States",
  CA: "Toronto, Canada",
  GB: "London, United Kingdom",
  DE: "Berlin, Germany",
  FR: "Paris, France",
  ES: "Madrid, Spain",
  IT: "Milan, Italy",
  NL: "Amsterdam, Netherlands",
  BR: "São Paulo, Brazil",
  JP: "Tokyo, Japan",
  AE: "Dubai, United Arab Emirates",
  SA: "Riyadh, Saudi Arabia",
  QA: "Doha, Qatar",
  KW: "Kuwait City, Kuwait",
  OM: "Muscat, Oman",
  BH: "Manama, Bahrain",
  PK: "Karachi, Pakistan",
  IN: "Bengaluru, India",
  BD: "Dhaka, Bangladesh",
  NP: "Kathmandu, Nepal",
  LK: "Colombo, Sri Lanka",
  PH: "Manila, Philippines",
  MY: "Kuala Lumpur, Malaysia",
  SG: "Singapore",
  ID: "Jakarta, Indonesia",
  EG: "Cairo, Egypt",
  JO: "Amman, Jordan",
  TR: "Istanbul, Turkey",
  ZA: "Johannesburg, South Africa",
  NG: "Lagos, Nigeria",
  KE: "Nairobi, Kenya",
  AU: "Sydney, Australia",
};

const PROFILES: Record<string, SampleProfile> = {
  gulf: {
    fullName: "Omar Al-Harbi",
    title: "Project Manager",
    email: "omar.alharbi@example.com",
    phone: "+966 50 000 0000",
    linkedin: "linkedin.com/in/example-omar",
    personal: { dateOfBirth: "12 March 1990", maritalStatus: "Married", visaStatus: "Employment visa", iqamaStatus: "Transferable — valid to 2027", drivingLicence: "Saudi licence" },
    summary:
      "Project manager with nine years delivering infrastructure and digital programmes across the Gulf. Comfortable leading cross-functional teams and reporting to executive sponsors.",
    experience: [
      {
        role: "Senior Project Manager",
        company: "Gulf Horizon Contracting",
        location: "Riyadh",
        start: "2020",
        end: "Present",
        bullets: [
          "Delivered a SAR 48M facilities programme two months ahead of schedule",
          "Introduced a weekly risk review that cut rework by 18%",
          "Led a team of 14 engineers and coordinators across three sites",
        ],
      },
      {
        role: "Project Engineer",
        company: "Al Noor Group",
        location: "Doha",
        start: "2016",
        end: "2020",
        bullets: ["Managed procurement for a 120-unit residential build", "Coordinated subcontractors across a 24-month schedule"],
      },
    ],
    education: [
      { degree: "BSc Civil Engineering", institution: "Jordan University of Science and Technology", location: "Irbid", start: "2011", end: "2015" },
    ],
    skills: [
      { label: "Project delivery", items: ["Programme planning", "Risk management", "Cost control", "Stakeholder reporting"] },
      { label: "Tools", items: ["Primavera P6", "MS Project", "Power BI"] },
    ],
    languages: [
      { name: "Arabic", level: "Native" },
      { name: "English", level: "Fluent" },
    ],
    certifications: [{ name: "PMP", issuer: "Project Management Institute", date: "2019" }],
  },
  southAsia: {
    fullName: "Aisha Rahman",
    title: "Software Engineer",
    email: "aisha.rahman@example.com",
    phone: "+92 300 0000000",
    linkedin: "linkedin.com/in/example-aisha",
    personal: { dateOfBirth: "5 July 1993", maritalStatus: "Single" },
    summary:
      "Software engineer with six years building web applications in TypeScript and Node.js. Focused on reliable APIs, clear tests and measurable performance gains.",
    experience: [
      {
        role: "Senior Software Engineer",
        company: "Cedar Labs",
        location: "Karachi",
        start: "2021",
        end: "Present",
        bullets: [
          "Cut API response times by 45% by adding caching and query tuning",
          "Introduced automated tests that reduced production bugs by a third",
          "Mentored three junior engineers through their first releases",
        ],
      },
      {
        role: "Software Engineer",
        company: "Bright Systems",
        location: "Lahore",
        start: "2018",
        end: "2021",
        bullets: ["Built a customer portal used by 20,000 monthly users", "Migrated a monolith to a modular service structure"],
      },
    ],
    education: [
      { degree: "BSc Computer Science", institution: "National University of Sciences and Technology", location: "Islamabad", start: "2014", end: "2018" },
    ],
    skills: [
      { label: "Languages", items: ["TypeScript", "JavaScript", "Python", "SQL"] },
      { label: "Frameworks", items: ["React", "Node.js", "Next.js", "PostgreSQL"] },
    ],
    languages: [
      { name: "Urdu", level: "Native" },
      { name: "English", level: "Fluent" },
    ],
    certifications: [{ name: "AWS Certified Developer — Associate", issuer: "Amazon Web Services", date: "2023" }],
  },
  sea: {
    fullName: "Miguel Santos",
    title: "Operations Manager",
    email: "miguel.santos@example.com",
    phone: "+63 900 000 0000",
    linkedin: "linkedin.com/in/example-miguel",
    personal: { dateOfBirth: "22 January 1988", maritalStatus: "Married" },
    summary:
      "Operations manager with eight years running multi-site logistics. Known for tightening processes without slowing the team down.",
    experience: [
      {
        role: "Operations Manager",
        company: "Harbour Logistics",
        location: "Manila",
        start: "2019",
        end: "Present",
        bullets: [
          "Reduced order-processing time by 30% across four warehouses",
          "Built a shift-planning model that cut overtime costs by 12%",
          "Managed a team of 40 across three locations",
        ],
      },
      {
        role: "Operations Supervisor",
        company: "Pacific Freight",
        location: "Cebu",
        start: "2015",
        end: "2019",
        bullets: ["Improved stock accuracy from 91% to 98%", "Introduced a daily safety briefing"],
      },
    ],
    education: [
      { degree: "BS Industrial Engineering", institution: "University of the Philippines", location: "Manila", start: "2009", end: "2013" },
    ],
    skills: [
      { label: "Operations", items: ["Process improvement", "Inventory control", "Shift planning", "Supplier management"] },
      { label: "Tools", items: ["SAP", "Excel", "Power BI"] },
    ],
    languages: [
      { name: "Filipino", level: "Native" },
      { name: "English", level: "Fluent" },
    ],
  },
  africa: {
    fullName: "Thandiwe Nkosi",
    title: "Financial Analyst",
    email: "thandiwe.nkosi@example.com",
    phone: "+27 11 000 0000",
    linkedin: "linkedin.com/in/example-thandiwe",
    personal: { dateOfBirth: "3 September 1991", maritalStatus: "Single" },
    summary:
      "Financial analyst with seven years in FP&A and reporting. Turns messy spreadsheets into models a leadership team can act on.",
    experience: [
      {
        role: "Senior Financial Analyst",
        company: "Cape Capital Partners",
        location: "Johannesburg",
        start: "2020",
        end: "Present",
        bullets: [
          "Rebuilt the monthly reporting pack, cutting close time from nine days to five",
          "Built a three-year forecasting model used for a major funding round",
          "Partnered with four department heads on annual budgets",
        ],
      },
      {
        role: "Financial Analyst",
        company: "Ubuntu Retail",
        location: "Durban",
        start: "2016",
        end: "2020",
        bullets: ["Automated variance reporting in Excel and Power Query", "Supported a store-expansion business case"],
      },
    ],
    education: [
      { degree: "BCom Accounting", institution: "University of Cape Town", location: "Cape Town", start: "2011", end: "2015" },
    ],
    skills: [
      { label: "Finance", items: ["FP&A", "Budgeting", "Variance analysis", "Financial modelling"] },
      { label: "Tools", items: ["Excel", "Power Query", "Power BI", "SQL"] },
    ],
    languages: [
      { name: "English", level: "Native" },
      { name: "isiZulu", level: "Conversational" },
    ],
  },
  mena: {
    fullName: "Yusuf Demir",
    title: "Mechanical Engineer",
    email: "yusuf.demir@example.com",
    phone: "+90 500 000 0000",
    linkedin: "linkedin.com/in/example-yusuf",
    personal: { dateOfBirth: "18 November 1990", maritalStatus: "Married" },
    summary:
      "Mechanical engineer with eight years in manufacturing and maintenance. Comfortable owning a line from design review to commissioning.",
    experience: [
      {
        role: "Mechanical Engineer",
        company: "Anadolu Manufacturing",
        location: "Istanbul",
        start: "2019",
        end: "Present",
        bullets: [
          "Reduced unplanned downtime by 22% through a preventive-maintenance programme",
          "Led commissioning of two production lines",
          "Standardised spare-parts planning across the plant",
        ],
      },
      {
        role: "Junior Engineer",
        company: "Marmara Systems",
        location: "Bursa",
        start: "2016",
        end: "2019",
        bullets: ["Supported design reviews and tolerance analysis", "Improved a fixture design that cut setup time by 15%"],
      },
    ],
    education: [
      { degree: "BSc Mechanical Engineering", institution: "Istanbul Technical University", location: "Istanbul", start: "2011", end: "2015" },
    ],
    skills: [
      { label: "Engineering", items: ["Preventive maintenance", "Commissioning", "Tolerance analysis", "Lean manufacturing"] },
      { label: "Tools", items: ["SolidWorks", "AutoCAD", "SAP PM"] },
    ],
    languages: [
      { name: "Turkish", level: "Native" },
      { name: "English", level: "Professional" },
    ],
  },
  europe: {
    fullName: "Lukas Weber",
    title: "Mechanical Engineer",
    email: "lukas.weber@example.com",
    phone: "+49 30 0000000",
    linkedin: "linkedin.com/in/example-lukas",
    personal: { dateOfBirth: "7 April 1989", maritalStatus: "Single" },
    summary:
      "Mechanical engineer with nine years in automotive supply. Focused on quality, commissioning and predictable delivery.",
    experience: [
      {
        role: "Mechanical Engineer",
        company: "Rheinwerk Automotive",
        location: "Stuttgart",
        start: "2018",
        end: "Present",
        bullets: [
          "Cut line downtime by 20% with a preventive-maintenance programme",
          "Led commissioning of a new assembly cell",
          "Owned supplier quality for eight components",
        ],
      },
      {
        role: "Design Engineer",
        company: "Nordbau Systems",
        location: "Hamburg",
        start: "2014",
        end: "2018",
        bullets: ["Delivered fixture redesigns that cut setup time by 15%", "Supported tolerance and FMEA reviews"],
      },
    ],
    education: [
      { degree: "MSc Mechanical Engineering", institution: "Technical University of Munich", location: "Munich", start: "2011", end: "2014" },
    ],
    skills: [
      { label: "Engineering", items: ["Quality management", "Commissioning", "FMEA", "Lean manufacturing"] },
      { label: "Tools", items: ["SolidWorks", "AutoCAD", "SAP"] },
    ],
    languages: [
      { name: "German", level: "Native" },
      { name: "English", level: "Fluent" },
    ],
    certifications: [{ name: "Six Sigma Green Belt", issuer: "ASQ", date: "2021" }],
  },
  anglo: {
    fullName: "Jordan Ellis",
    title: "Product Manager",
    email: "jordan.ellis@example.com",
    phone: "+1 555 0100",
    linkedin: "linkedin.com/in/example-jordan",
    personal: {},
    summary:
      "Product manager with seven years shipping B2B software. Works closely with design and engineering, and measures success by outcomes rather than output.",
    experience: [
      {
        role: "Senior Product Manager",
        company: "Northwind Software",
        location: "London",
        start: "2021",
        end: "Present",
        bullets: [
          "Grew activation by 28% after rebuilding the onboarding flow",
          "Ran discovery that led to a new reporting feature adopted by 40% of accounts",
          "Led a squad of eight across product, design and engineering",
        ],
      },
      {
        role: "Product Manager",
        company: "Helix Digital",
        location: "Manchester",
        start: "2017",
        end: "2021",
        bullets: ["Shipped a self-serve billing portal", "Introduced quarterly roadmap reviews with customers"],
      },
    ],
    education: [
      { degree: "BA Economics", institution: "University of Bristol", location: "Bristol", start: "2010", end: "2013" },
    ],
    skills: [
      { label: "Product", items: ["Discovery", "Roadmapping", "Experiment design", "Stakeholder management"] },
      { label: "Tools", items: ["Jira", "Figma", "SQL", "Amplitude"] },
    ],
    languages: [{ name: "English", level: "Native" }],
    certifications: [{ name: "Certified Scrum Product Owner", issuer: "Scrum Alliance", date: "2020" }],
  },
  japan: {
    fullName: "Haruto Sato",
    title: "Data Analyst",
    email: "haruto.sato@example.com",
    phone: "+81 90 0000 0000",
    linkedin: "linkedin.com/in/example-haruto",
    personal: { dateOfBirth: "2 February 1992", maritalStatus: "Single" },
    summary:
      "Data analyst with five years turning product and sales data into decisions. Comfortable with SQL, dashboards and clear written summaries.",
    experience: [
      {
        role: "Data Analyst",
        company: "Sakura Digital",
        location: "Tokyo",
        start: "2020",
        end: "Present",
        bullets: [
          "Built dashboards used daily by 60 staff",
          "Cut reporting time by 40% with automated queries",
          "Supported pricing decisions with cohort analysis",
        ],
      },
      {
        role: "Junior Analyst",
        company: "Kanto Retail",
        location: "Yokohama",
        start: "2017",
        end: "2020",
        bullets: ["Automated weekly sales reports", "Improved data quality checks"],
      },
    ],
    education: [
      { degree: "BSc Statistics", institution: "Keio University", location: "Tokyo", start: "2013", end: "2017" },
    ],
    skills: [
      { label: "Analysis", items: ["SQL", "Python", "Cohort analysis", "A/B testing"] },
      { label: "Tools", items: ["Tableau", "BigQuery", "Excel"] },
    ],
    languages: [
      { name: "Japanese", level: "Native" },
      { name: "English", level: "Professional" },
    ],
  },
  int: {
    fullName: "Alex Morgan",
    title: "Programme Manager",
    email: "alex.morgan@example.com",
    phone: "+44 7700 900000",
    linkedin: "linkedin.com/in/example-alex",
    personal: {},
    summary:
      "Programme manager with nine years coordinating complex, multi-team delivery. Calm under pressure and clear in writing.",
    experience: [
      {
        role: "Programme Manager",
        company: "Openfield Group",
        location: "Remote",
        start: "2020",
        end: "Present",
        bullets: [
          "Delivered a 12-month platform migration on time and within budget",
          "Introduced a single delivery dashboard across five teams",
          "Managed risks and dependencies for 40 contributors",
        ],
      },
      {
        role: "Project Lead",
        company: "Civic Works",
        location: "London",
        start: "2015",
        end: "2020",
        bullets: ["Coordinated a public-sector rollout across three regions", "Cut delivery delays by a third"],
      },
    ],
    education: [
      { degree: "BA Politics", institution: "University of Leeds", location: "Leeds", start: "2007", end: "2010" },
    ],
    skills: [
      { label: "Delivery", items: ["Programme planning", "Risk management", "Stakeholder communication"] },
      { label: "Tools", items: ["Jira", "Confluence", "Excel"] },
    ],
    languages: [{ name: "English", level: "Native" }],
  },
};

const REGION_KEY: Record<string, string> = {
  SA: "gulf", QA: "gulf", AE: "gulf", KW: "gulf", OM: "gulf", BH: "gulf",
  PK: "southAsia", IN: "southAsia", BD: "southAsia", NP: "southAsia", LK: "southAsia",
  PH: "sea", MY: "sea", SG: "sea", ID: "sea",
  ZA: "africa", NG: "africa", KE: "africa",
  EG: "mena", JO: "mena", TR: "mena",
  DE: "europe", FR: "europe", ES: "europe", IT: "europe", NL: "europe", BR: "europe",
  US: "anglo", CA: "anglo", GB: "anglo", AU: "anglo",
  JP: "japan",
  INT: "int",
};

/** Synthetic sample CV for a country, used by previews and the smoke test. */
export function buildCountrySampleCv(code: string): CvDocument {
  const template = getCountryTemplate(code);
  const profile = PROFILES[REGION_KEY[template.code] ?? "int"] ?? PROFILES.int;
  const newId = () => crypto.randomUUID();
  const nationality = NATIONALITY[template.code] ?? "";
  const location = LOCATION[template.code] ?? profile.personal.nationality ?? "";

  const sections: CvSection[] = template.sectionOrder.map((kind) => ({
    id: newId(),
    kind,
    title: template.headings[kind] ?? BASE_HEADINGS[kind],
    visible: true,
  }));

  return {
    id: `sample-${template.code.toLowerCase()}`,
    name: `${template.name} CV (sample)`,
    templateId: template.templateId,
    country: template.code,
    contact: {
      fullName: profile.fullName,
      title: profile.title,
      email: profile.email,
      phone: profile.phone,
      location,
      linkedin: profile.linkedin,
    },
    personalDetails: { ...profile.personal, ...(nationality ? { nationality } : {}) },
    personalFields: [...template.personalFields],
    headingLanguage: "en",
    summary: profile.summary,
    sections,
    experience: profile.experience.map((item) => ({ ...item, id: newId(), bullets: [] })),
    responsibilities: profile.experience
      .filter((item) => item.bullets.length > 0)
      .map((item) => ({
        id: newId(),
        heading: [item.role, item.company].filter(Boolean).join(" · "),
        bullets: item.bullets,
      })),
    education: profile.education.map((item) => ({ ...item, id: newId() })),
    skills: profile.skills.map((item) => ({ ...item, id: newId() })),
    projects: [],
    languages: profile.languages.map((item) => ({ ...item, id: newId() })),
    certifications: (profile.certifications ?? []).map((item) => ({ ...item, id: newId() })),
    awards: [],
  };
}

export const REQUIRED_COUNTRY_CODES = [
  "SA", "QA", "AE", "KW", "OM", "BH", "PK", "IN", "BD", "PH", "EG", "JO",
  "GB", "US", "CA", "DE", "FR", "AU", "MY", "SG", "ZA", "NG", "KE", "TR",
  "ID", "NP", "LK", "INT",
];

export function countryTemplatePath(code: string): string {
  return `/cv/templates/${code.toLowerCase()}`;
}

export function countryTemplateSeoTitle(code: string): string {
  const template = getCountryTemplate(code);
  return `${template.name} CV Template — Free, Editable | DOCNYX`;
}

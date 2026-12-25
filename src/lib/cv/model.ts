export type CvContact = {
  fullName: string;
  title?: string;
  email?: string;
  phone?: string;
  location?: string;
  website?: string;
  linkedin?: string;
};

/** Optional personal details some markets expect (never used to discriminate). */
export type PersonalFieldKey =
  | "dateOfBirth"
  | "nationality"
  | "maritalStatus"
  | "visaStatus"
  | "drivingLicence"
  | "iqamaStatus"
  | "iqamaNumber"
  | "location";

export type CvPersonalDetails = Partial<Record<PersonalFieldKey, string>>;

/** A cropped, print-quality photo stored with the CV as a data URL. */
export type CvPhoto = {
  /** `data:image/jpeg;base64,…` — always pre-cropped to the template's photo ratio. */
  dataUrl: string;
  /** Intrinsic pixel size of the cropped image (for print-quality guarantees). */
  width: number;
  height: number;
};

/** Photo slots use a 3:4 portrait ratio (width:height). */
export const CV_PHOTO_ASPECT = 3 / 4;


export const PERSONAL_FIELD_LABELS: Record<PersonalFieldKey, string> = {
  dateOfBirth: "Date of birth",
  nationality: "Nationality",
  maritalStatus: "Marital status",
  visaStatus: "Visa status",
  drivingLicence: "Driving licence",
  iqamaStatus: "Iqama / transferable status",
  iqamaNumber: "Iqama No",
  location: "Location",
};

export const PERSONAL_FIELD_ORDER: PersonalFieldKey[] = [
  "dateOfBirth",
  "nationality",
  "maritalStatus",
  "visaStatus",
  "iqamaStatus",
  "iqamaNumber",
  "location",
  "drivingLicence",
];

export type CvExperienceItem = {
  id: string;
  /** Designation / job title. */
  role: string;
  company: string;
  /** Project worked on in this role. */
  project?: string;
  /** Client the project was delivered for. */
  client?: string;
  location?: string;
  start?: string;
  end?: string;
  /**
   * Legacy description bullets. Work Experience no longer carries a
   * description: migration moves these into Roles & Responsibilities.
   * Kept on the type so old drafts still parse.
   */
  bullets: string[];
};

export type CvResponsibilityItem = {
  id: string;
  /** Role / project heading these responsibilities belong to. */
  heading: string;
  bullets: string[];
};

export type CvEducationItem = {
  id: string;
  degree: string;
  institution: string;
  location?: string;
  start?: string;
  end?: string;
  detail?: string;
};

export type CvProjectItem = {
  id: string;
  name: string;
  detail?: string;
  link?: string;
  bullets: string[];
};

export type CvSkillGroup = {
  id: string;
  label: string;
  items: string[];
};

export type CvLanguageItem = {
  id: string;
  name: string;
  level?: string;
};

export type CvCertificationItem = {
  id: string;
  name: string;
  issuer?: string;
  date?: string;
};

export type CvSectionKind =
  | "objective"
  | "summary"
  | "experience"
  | "responsibilities"
  | "education"
  | "skills"
  | "computerSkills"
  | "technicalSkills"
  | "skillsCompetencies"
  | "projects"
  | "languages"
  | "certifications"
  | "awards"
  | "declaration";

export type CvSection = {
  id: string;
  kind: CvSectionKind;
  title: string;
  visible: boolean;
};

export type CvDocument = {
  id: string;
  name: string;
  templateId: string;
  targetRole?: string;
  /** ISO country code (or "INT") selecting the regional convention pack. */
  country?: string;
  contact: CvContact;
  /** Optional personal details, shown only when enabled in `personalFields`. */
  personalDetails?: CvPersonalDetails;
  /** Optional cropped photo, rendered in the template's photo slot when present. */
  photo?: CvPhoto;
  /** For markets that normally omit a photo, set true to show a slot anyway. */
  photoEnabled?: boolean;
  /** Which personal-detail rows to display; omitted means "use the country template default". */
  personalFields?: PersonalFieldKey[];
  /** Language for section headings (Arabic available for some templates). */
  headingLanguage?: "en" | "ar";
  summary: string;
  /** Optional Career Objective (Saudi/Gulf structure); empty = hidden. */
  objective?: string;
  /** Optional Declaration closing section; empty = hidden. */
  declaration?: string;
  sections: CvSection[];
  experience: CvExperienceItem[];
  responsibilities: CvResponsibilityItem[];
  education: CvEducationItem[];
  skills: CvSkillGroup[];
  /** Optional full-line skills sections; empty means hidden everywhere. */
  computerSkills?: string;
  technicalSkills?: string;
  skillsCompetencies?: string;
  projects: CvProjectItem[];
  languages: CvLanguageItem[];
  certifications: CvCertificationItem[];
  awards: string[];
  updatedAt?: string;
  createdAt?: string;
};

export const SECTION_KINDS: { kind: CvSectionKind; label: string }[] = [
  { kind: "objective", label: "Career Objective" },
  { kind: "summary", label: "Professional summary" },
  { kind: "experience", label: "Work experience" },
  { kind: "responsibilities", label: "Roles & Responsibilities" },
  { kind: "education", label: "Education" },
  { kind: "skills", label: "Skills" },
  { kind: "computerSkills", label: "Computer Skills" },
  { kind: "technicalSkills", label: "Technical Skills" },
  { kind: "skillsCompetencies", label: "Skills & Competencies" },
  { kind: "projects", label: "Projects" },
  { kind: "certifications", label: "Certifications" },
  { kind: "languages", label: "Languages" },
  { kind: "awards", label: "Awards" },
  { kind: "declaration", label: "Declaration" },
];

export function createEmptyCv(name = "Untitled CV"): CvDocument {
  return {
    id: crypto.randomUUID(),
    name,
    templateId: "modern-single",
    country: "INT",
    contact: { fullName: "" },
    personalDetails: {},
    headingLanguage: "en",
    summary: "",
    sections: [
      { id: crypto.randomUUID(), kind: "objective", title: "Career Objective", visible: true },
      { id: crypto.randomUUID(), kind: "summary", title: "Professional summary", visible: true },
      { id: crypto.randomUUID(), kind: "experience", title: "Work experience", visible: true },
      { id: crypto.randomUUID(), kind: "responsibilities", title: "Roles & Responsibilities", visible: true },
      { id: crypto.randomUUID(), kind: "education", title: "Education", visible: true },
      { id: crypto.randomUUID(), kind: "skills", title: "Skills", visible: true },
      { id: crypto.randomUUID(), kind: "computerSkills", title: "Computer Skills", visible: true },
      { id: crypto.randomUUID(), kind: "technicalSkills", title: "Technical Skills", visible: true },
      { id: crypto.randomUUID(), kind: "skillsCompetencies", title: "Skills & Competencies", visible: true },
      { id: crypto.randomUUID(), kind: "projects", title: "Projects", visible: true },
      { id: crypto.randomUUID(), kind: "certifications", title: "Certifications", visible: false },
      { id: crypto.randomUUID(), kind: "languages", title: "Languages", visible: false },
      { id: crypto.randomUUID(), kind: "awards", title: "Awards", visible: false },
      { id: crypto.randomUUID(), kind: "declaration", title: "Declaration", visible: true },
    ],
    experience: [],
    responsibilities: [],
    education: [],
    skills: [],
    projects: [],
    languages: [],
    certifications: [],
    awards: [],
  };
}

/**
 * Migration for older drafts: guarantee every section kind exists exactly
 * once, so a draft saved before a section (e.g. projects) existed gains it
 * instead of silently hiding that content in preview and exports. Missing
 * sections are added visible; empty sections render nothing, so an old CV
 * is never harmed by the addition. Existing sections, order and visibility
 * are preserved.
 */
export function ensureAllSections(cv: CvDocument): CvDocument {
  const present = new Set(cv.sections.map((section) => section.kind));
  const missing = SECTION_KINDS.filter(({ kind }) => !present.has(kind));
  // Work Experience carries no description: legacy bullets move into the
  // Roles & Responsibilities section, headed by designation and company,
  // so no draft content is lost.
  const legacy = cv.experience.filter((item) => item.bullets?.some((b) => b.trim()));
  const responsibilities = [
    ...(cv.responsibilities ?? []),
    ...legacy.map((item) => ({
      id: crypto.randomUUID(),
      heading: [item.role, item.company].filter(Boolean).join(" · "),
      bullets: item.bullets.filter((b) => b.trim()),
    })),
  ];
  if (missing.length === 0 && legacy.length === 0 && cv.responsibilities) return cv;
  return {
    ...cv,
    sections: [
      ...cv.sections,
      ...missing.map(({ kind, label }) => ({
        id: crypto.randomUUID(),
        kind,
        title: label,
        visible: true,
      })),
    ],
    projects: cv.projects ?? [],
    responsibilities,
    experience: cv.experience.map((item) => ({ ...item, bullets: [] })),
  };
}

export function visibleSections(cv: CvDocument): CvSection[] {
  return cv.sections.filter((section) => section.visible);
}

export function countWords(cv: CvDocument): number {
  const words = (value: string | undefined) =>
    (value ?? "")
      .split(/\s+/)
      .filter((word) => /[A-Za-z؀-ۿ]/.test(word)).length;

  let total = words(cv.summary);
  for (const item of cv.experience) {
    total += words(item.role) + words(item.company);
    total += item.bullets.reduce((sum, bullet) => sum + words(bullet), 0);
  }
  for (const item of cv.education) {
    total += words(item.degree) + words(item.institution) + words(item.detail);
  }
  for (const group of cv.skills) {
    total += words(group.label) + group.items.reduce((sum, skill) => sum + words(skill), 0);
  }
  for (const item of cv.projects) {
    total += words(item.name) + words(item.detail);
    total += item.bullets.reduce((sum, bullet) => sum + words(bullet), 0);
  }
  return total;
}

export function allBullets(cv: CvDocument): { section: string; text: string }[] {
  const bullets: { section: string; text: string }[] = [];
  for (const item of cv.experience) {
    item.bullets.forEach((bullet) => bullets.push({ section: `${item.role} · ${item.company}`, text: bullet }));
  }
  for (const item of cv.projects) {
    item.bullets.forEach((bullet) => bullets.push({ section: item.name, text: bullet }));
  }
  return bullets;
}

export function allSkills(cv: CvDocument): string[] {
  return cv.skills.flatMap((group) => group.items).filter(Boolean);
}

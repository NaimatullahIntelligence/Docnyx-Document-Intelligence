/**
 * Country packs: reviewed regional CV conventions.
 *
 * These are guidance, not law. A convention that is common in one market can be
 * discouraged or unlawful to weigh in another, so the packs describe what local
 * recruiters usually expect and let the candidate decide. Paper size is the one
 * convention applied automatically to exports.
 */

export type PaperSize = "a4" | "letter";

export type ConventionLevel = "expected" | "common" | "optional" | "avoid";

export type CountryPack = {
  /** ISO 3166-1 alpha-2 code, or "INT" for the neutral default. */
  code: string;
  name: string;
  region: string;
  paper: PaperSize;
  /** Whether a professional photo is usual. */
  photo: ConventionLevel;
  /** Whether date of birth, nationality or marital status are usual. */
  personalDetails: ConventionLevel;
  summary: string;
  notes: string[];
};

export const DEFAULT_COUNTRY_CODE = "INT";

export const COUNTRY_PACKS: CountryPack[] = [
  {
    code: "INT",
    name: "International / neutral",
    region: "Anywhere",
    paper: "a4",
    photo: "avoid",
    personalDetails: "avoid",
    summary:
      "A safe default when the market is unknown: A4 paper, no photo and no personal details beyond your contact information.",
    notes: [
      "Leaving out a photo, date of birth, nationality and marital status never weakens a CV.",
      "Keep achievements quantified and focus the page on the role you are applying for.",
    ],
  },
  {
    code: "US",
    name: "United States",
    region: "North America",
    paper: "letter",
    photo: "avoid",
    personalDetails: "avoid",
    summary:
      "US employers generally expect a one-page, achievement-focused resume on Letter paper. Photos and personal details are customarily omitted.",
    notes: [
      "Include a photo or personal details only if an employer explicitly asks.",
      "One page is usual early in a career; two pages are acceptable with substantial experience.",
    ],
  },
  {
    code: "CA",
    name: "Canada",
    region: "North America",
    paper: "letter",
    photo: "avoid",
    personalDetails: "avoid",
    summary:
      "Canadian resumes normally follow the US pattern: Letter paper, no photo and no personal details.",
    notes: ["Highlight language skills where relevant.", "Keep the layout simple and keyword-friendly for applicant tracking systems."],
  },
  {
    code: "GB",
    name: "United Kingdom",
    region: "Europe",
    paper: "a4",
    photo: "avoid",
    personalDetails: "avoid",
    summary:
      "UK CVs usually use A4, omit a photo and leave out personal details; a short personal statement is common.",
    notes: ["Two pages are normal.", "A personal statement above your experience is widely expected."],
  },
  {
    code: "DE",
    name: "Germany",
    region: "Europe",
    paper: "a4",
    photo: "common",
    personalDetails: "common",
    summary:
      "German applications commonly include a professional photo and may state date of birth or nationality, although this is increasingly optional.",
    notes: [
      "A photo is conventional but not legally required.",
      "Include personal details only if you are comfortable doing so.",
    ],
  },
  {
    code: "FR",
    name: "France",
    region: "Europe",
    paper: "a4",
    photo: "optional",
    personalDetails: "avoid",
    summary:
      "French CVs sometimes include a photo, but personal details other than contact information are usually left out.",
    notes: ["One page is common early in a career.", "A short headline describing your target role helps."],
  },
  {
    code: "ES",
    name: "Spain",
    region: "Europe",
    paper: "a4",
    photo: "common",
    personalDetails: "optional",
    summary: "Spanish CVs often include a photo and may state a date of birth.",
    notes: ["Keep the length to one or two pages.", "Language levels are useful to list explicitly."],
  },
  {
    code: "IT",
    name: "Italy",
    region: "Europe",
    paper: "a4",
    photo: "common",
    personalDetails: "optional",
    summary: "Italian CVs commonly include a professional photo and basic personal details.",
    notes: ["A photo is customary but optional.", "State your language proficiency clearly."],
  },
  {
    code: "NL",
    name: "Netherlands",
    region: "Europe",
    paper: "a4",
    photo: "avoid",
    personalDetails: "avoid",
    summary: "Dutch CVs usually omit photos and personal details and emphasise results and motivation.",
    notes: ["Keep it concise and factual.", "A short motivation letter is often expected alongside the CV."],
  },
  {
    code: "AE",
    name: "United Arab Emirates",
    region: "Middle East",
    paper: "a4",
    photo: "common",
    personalDetails: "common",
    summary:
      "Gulf applications often include a photo and state nationality or visa status, because employers assess work-authorisation early.",
    notes: ["Visa status and notice period are commonly stated.", "Include a photo only if you are comfortable doing so."],
  },
  {
    code: "SA",
    name: "Saudi Arabia",
    region: "Middle East",
    paper: "a4",
    photo: "common",
    personalDetails: "common",
    summary: "Saudi applications commonly include a photo and personal details such as nationality and visa status.",
    notes: ["State your iqama/visa status if you are not a national.", "Arabic and English versions are often useful."],
  },
  {
    code: "PK",
    name: "Pakistan",
    region: "South Asia",
    paper: "a4",
    photo: "common",
    personalDetails: "common",
    summary: "Pakistani CVs commonly include a photo, date of birth and nationality.",
    notes: ["These details are conventional but optional.", "Keep the focus on results and relevant skills."],
  },
  {
    code: "IN",
    name: "India",
    region: "South Asia",
    paper: "a4",
    photo: "common",
    personalDetails: "common",
    summary: "Indian CVs commonly include a photo and personal details such as date of birth and nationality.",
    notes: ["Two pages are common.", "A skills section near the top helps with keyword screening."],
  },
  {
    code: "AU",
    name: "Australia",
    region: "Oceania",
    paper: "a4",
    photo: "avoid",
    personalDetails: "avoid",
    summary: "Australian resumes normally omit photos and personal details and emphasise demonstrated results.",
    notes: ["Two pages are usual.", "Include work rights or visa status where relevant."],
  },
  {
    code: "BR",
    name: "Brazil",
    region: "South America",
    paper: "a4",
    photo: "optional",
    personalDetails: "avoid",
    summary: "Brazilian CVs may include a photo but usually leave out personal details beyond contact information.",
    notes: ["Keep it to one or two pages.", "A short objective or summary is common."],
  },
  {
    code: "JP",
    name: "Japan",
    region: "East Asia",
    paper: "a4",
    photo: "expected",
    personalDetails: "common",
    summary:
      "Japanese applications often use a rirekisho (personal-history) form that expects a photo and personal details; a shokumu keirekisho (work-history CV) is different.",
    notes: [
      "Check which document the employer requested before adding a photo.",
      "A Japanese-language version is often expected.",
    ],
  },
  {
    code: "ZA",
    name: "South Africa",
    region: "Africa",
    paper: "a4",
    photo: "optional",
    personalDetails: "avoid",
    summary: "South African CVs may include a photo but usually omit personal details other than contact information.",
    notes: ["Two pages are common.", "List matric and tertiary qualifications clearly."],
  },
  {
    code: "QA",
    name: "Qatar",
    region: "Middle East",
    paper: "a4",
    photo: "common",
    personalDetails: "common",
    summary:
      "Qatar applications commonly include a photo and state nationality, visa status or transferable sponsorship because work authorisation is assessed early.",
    notes: ["State your visa/sponsorship status if you are not a national.", "Arabic and English versions are often useful."],
  },
  {
    code: "KW",
    name: "Kuwait",
    region: "Middle East",
    paper: "a4",
    photo: "common",
    personalDetails: "common",
    summary:
      "Kuwaiti CVs commonly include a photo and personal details such as nationality and residency or visa status.",
    notes: ["Mention your residency/work-permit status and notice period.", "A photo is customary but optional."],
  },
  {
    code: "OM",
    name: "Oman",
    region: "Middle East",
    paper: "a4",
    photo: "common",
    personalDetails: "common",
    summary:
      "Omani applications often include a photo and state nationality or visa status, since employers weigh work authorisation early.",
    notes: ["Arabic and English versions are often useful.", "State your visa status clearly if you are an expatriate."],
  },
  {
    code: "BH",
    name: "Bahrain",
    region: "Middle East",
    paper: "a4",
    photo: "common",
    personalDetails: "common",
    summary:
      "Bahraini CVs commonly include a photo and personal details such as nationality and visa status.",
    notes: ["Mention sponsorship/visa status and notice period.", "Keep to one or two pages."],
  },
  {
    code: "BD",
    name: "Bangladesh",
    region: "South Asia",
    paper: "a4",
    photo: "common",
    personalDetails: "common",
    summary: "Bangladeshi CVs commonly include a photo, date of birth and nationality.",
    notes: ["One to two pages is usual.", "List your degree, institution and result clearly."],
  },
  {
    code: "PH",
    name: "Philippines",
    region: "South Asia",
    paper: "a4",
    photo: "common",
    personalDetails: "common",
    summary:
      "Philippine resumes commonly include a photo and personal details such as date of birth, nationality and civil status.",
    notes: ["One to two pages is usual.", "A short objective or summary is common."],
  },
  {
    code: "EG",
    name: "Egypt",
    region: "Middle East",
    paper: "a4",
    photo: "common",
    personalDetails: "common",
    summary: "Egyptian CVs commonly include a photo and personal details such as date of birth and nationality.",
    notes: ["One to two pages is usual.", "Arabic and English versions are often useful."],
  },
  {
    code: "JO",
    name: "Jordan",
    region: "Middle East",
    paper: "a4",
    photo: "common",
    personalDetails: "common",
    summary: "Jordanian CVs commonly include a photo and personal details such as date of birth and nationality.",
    notes: ["Arabic and English versions are often useful.", "State languages and their levels clearly."],
  },
  {
    code: "MY",
    name: "Malaysia",
    region: "South East Asia",
    paper: "a4",
    photo: "common",
    personalDetails: "common",
    summary: "Malaysian CVs commonly include a photo and personal details such as date of birth and nationality.",
    notes: ["One to two pages is usual.", "State your languages and work-authorisation status."],
  },
  {
    code: "SG",
    name: "Singapore",
    region: "South East Asia",
    paper: "a4",
    photo: "avoid",
    personalDetails: "avoid",
    summary:
      "Singaporean CVs are usually a concise, achievement-focused document without a photo or personal details.",
    notes: ["Two pages are normal for experienced candidates.", "State your work-pass eligibility if you are not a citizen or PR."],
  },
  {
    code: "NG",
    name: "Nigeria",
    region: "Africa",
    paper: "a4",
    photo: "optional",
    personalDetails: "common",
    summary:
      "Nigerian CVs often state date of birth, nationality and marital status; a photo is optional.",
    notes: ["Two pages are common.", "List your NYSC status and qualifications clearly."],
  },
  {
    code: "KE",
    name: "Kenya",
    region: "Africa",
    paper: "a4",
    photo: "optional",
    personalDetails: "common",
    summary:
      "Kenyan CVs often state date of birth, nationality and marital status; a photo is optional.",
    notes: ["Two pages are common.", "Include referees or state that they are available on request."],
  },
  {
    code: "TR",
    name: "Turkey",
    region: "Europe / Middle East",
    paper: "a4",
    photo: "common",
    personalDetails: "common",
    summary: "Turkish CVs commonly include a photo and personal details such as date of birth, nationality and marital status.",
    notes: ["One to two pages is usual.", "State military-service status where it applies."],
  },
  {
    code: "ID",
    name: "Indonesia",
    region: "South East Asia",
    paper: "a4",
    photo: "common",
    personalDetails: "common",
    summary: "Indonesian CVs commonly include a photo and personal details such as date of birth, nationality and marital status.",
    notes: ["One to two pages is usual.", "A short personal summary is common."],
  },
  {
    code: "NP",
    name: "Nepal",
    region: "South Asia",
    paper: "a4",
    photo: "common",
    personalDetails: "common",
    summary: "Nepali CVs commonly include a photo and personal details such as date of birth and nationality.",
    notes: ["One to two pages is usual.", "List your qualifications and institution clearly."],
  },
  {
    code: "LK",
    name: "Sri Lanka",
    region: "South Asia",
    paper: "a4",
    photo: "common",
    personalDetails: "common",
    summary: "Sri Lankan CVs commonly include a photo and personal details such as date of birth and nationality.",
    notes: ["Two pages are common.", "Include referees or state that they are available on request."],
  },
];

const PACK_BY_CODE = new Map(COUNTRY_PACKS.map((pack) => [pack.code.toUpperCase(), pack]));

export function getCountryPack(code?: string): CountryPack {
  if (!code) return PACK_BY_CODE.get(DEFAULT_COUNTRY_CODE)!;
  return PACK_BY_CODE.get(code.toUpperCase()) ?? PACK_BY_CODE.get(DEFAULT_COUNTRY_CODE)!;
}

export function paperSizeForCountry(code?: string): PaperSize {
  return getCountryPack(code).paper;
}

/** Page dimensions in PDF points. */
export function paperPoints(size: PaperSize): [number, number] {
  return size === "letter" ? [612, 792] : [595.28, 841.89];
}

/** Page dimensions in twentieths of a point (Word's twips). */
export function paperTwips(size: PaperSize): [number, number] {
  const [width, height] = paperPoints(size);
  return [Math.round(width * 20), Math.round(height * 20)];
}

/** Page dimensions in millimetres, for CSS. */
export function paperMillimetres(size: PaperSize): [number, number] {
  return size === "letter" ? [215.9, 279.4] : [210, 297];
}

export function paperLabel(size: PaperSize): string {
  return size === "letter" ? "US Letter" : "A4";
}

export const CONVENTION_LABELS: Record<ConventionLevel, string> = {
  expected: "Expected",
  common: "Common",
  optional: "Optional",
  avoid: "Usually omitted",
};

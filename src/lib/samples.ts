export type SampleDocument = {
  label: string;
  description: string;
  fileName: string;
  mime: string;
  url: string;
};

/**
 * Synthetic fixtures shipped with the app so a visitor can try a tool without
 * uploading their own document. Every file is generated in-repo and contains
 * only invented data (example.com addresses, "Example" names).
 */
export const TOOL_SAMPLES: Record<string, SampleDocument> = {
  "pdf-to-word": {
    label: "Bilingual letter (PDF)",
    description: "A short English/Arabic letter with a list and a signature block.",
    fileName: "docnyx-sample-letter-bilingual.pdf",
    mime: "application/pdf",
    url: "/samples/docnyx-sample-letter-bilingual.pdf",
  },
  "ocr-pdf": {
    label: "Scanned Arabic invoice (PDF)",
    description: "An image-only invoice with a ruled table, for testing OCR and searchable PDF export.",
    fileName: "docnyx-sample-invoice-ar.pdf",
    mime: "application/pdf",
    url: "/samples/docnyx-sample-invoice-ar.pdf",
  },
  "ocr-image": {
    label: "Arabic invoice (PNG)",
    description: "A rendered invoice image with Arabic and English text, for testing image OCR.",
    fileName: "docnyx-sample-invoice-ar.png",
    mime: "image/png",
    url: "/samples/docnyx-sample-invoice-ar.png",
  },
};

export const SAMPLE_CV_TEXT = `Alex Example
Product Designer
alex@example.com | +1 555 0100 | Sample City | linkedin.com/in/example

SUMMARY
Product designer with eight years of experience turning ambiguous briefs into clear, accessible interfaces. Focused on design systems, research and measurable outcomes.

EXPERIENCE
Senior Product Designer | Example Labs | 2021 - Present
• Led the redesign of a document workspace used by 40,000 monthly users.
• Built a design system that cut new-screen delivery time by 30%.
• Ran quarterly usability studies with customers across three regions.

Product Designer | Sample Studio | 2017 - 2021
• Shipped a mobile onboarding flow that raised activation by 18%.
• Partnered with engineering to ship accessible components.

EDUCATION
BA Interaction Design, Example University, 2013 - 2017

SKILLS
Design systems, accessibility, user research, prototyping, Figma, HTML, CSS

LANGUAGES
English (native), Arabic (professional)

CERTIFICATIONS
Accessible Design, Example Academy, 2022`;

import { z } from "zod";

export const cvDocumentSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(160),
  templateId: z.string().min(1).max(60),
  targetRole: z.string().max(160).optional(),
  country: z.string().max(8).optional(),
  personalDetails: z
    .object({
      dateOfBirth: z.string().max(60).optional(),
      nationality: z.string().max(80).optional(),
      maritalStatus: z.string().max(60).optional(),
      visaStatus: z.string().max(120).optional(),
      drivingLicence: z.string().max(80).optional(),
      iqamaStatus: z.string().max(120).optional(),
      iqamaNumber: z.string().max(60).optional(),
      location: z.string().max(120).optional(),
    })
    .optional(),
  personalFields: z
    .array(
      z.enum([
        "dateOfBirth",
        "nationality",
        "maritalStatus",
        "visaStatus",
        "drivingLicence",
        "iqamaStatus",
        "iqamaNumber",
        "location",
      ]),
    )
    .max(12)
    .optional(),
  photo: z
    .object({
      dataUrl: z.string().max(4_000_000),
      width: z.number().int().positive().max(20000),
      height: z.number().int().positive().max(20000),
    })
    .optional(),
  photoEnabled: z.boolean().optional(),
  headingLanguage: z.enum(["en", "ar"]).optional(),
  contact: z.object({
    fullName: z.string().max(160),
    title: z.string().max(160).optional(),
    email: z.string().max(200).optional(),
    phone: z.string().max(60).optional(),
    location: z.string().max(160).optional(),
    website: z.string().max(300).optional(),
    linkedin: z.string().max(300).optional(),
  }),
  summary: z.string().max(4000),
  sections: z
    .array(
      z.object({
        id: z.string().min(1),
        kind: z.enum([
          "summary",
          "experience",
          "responsibilities",
          "objective",
          "declaration",
          "computerSkills",
          "technicalSkills",
          "skillsCompetencies",
          "education",
          "skills",
          "projects",
          "languages",
          "certifications",
          "awards",
        ]),
        title: z.string().max(120),
        visible: z.boolean(),
      }),
    )
    .max(24),
  experience: z
    .array(
      z.object({
        id: z.string().min(1),
        role: z.string().max(200),
        company: z.string().max(200),
        project: z.string().max(240).optional(),
        client: z.string().max(200).optional(),
        location: z.string().max(200).optional(),
        start: z.string().max(40).optional(),
        end: z.string().max(40).optional(),
        bullets: z.array(z.string().max(800)).max(24),
      }),
    )
    .max(40),
  responsibilities: z
    .array(
      z.object({
        id: z.string().min(1),
        heading: z.string().max(300),
        bullets: z.array(z.string().max(800)).max(24),
      }),
    )
    .max(40)
    .default([]),
  education: z
    .array(
      z.object({
        id: z.string().min(1),
        degree: z.string().max(240),
        institution: z.string().max(240),
        location: z.string().max(200).optional(),
        start: z.string().max(40).optional(),
        end: z.string().max(40).optional(),
        detail: z.string().max(1200).optional(),
      }),
    )
    .max(20),
  skills: z
    .array(
      z.object({
        id: z.string().min(1),
        label: z.string().max(120),
        items: z.array(z.string().max(120)).max(60),
      }),
    )
    .max(12),
  objective: z.string().max(2000).optional(),
  declaration: z.string().max(2000).optional(),
  computerSkills: z.string().max(2000).optional(),
  technicalSkills: z.string().max(2000).optional(),
  skillsCompetencies: z.string().max(2000).optional(),
  projects: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().max(240),
        detail: z.string().max(1200).optional(),
        link: z.string().max(300).optional(),
        bullets: z.array(z.string().max(800)).max(16),
      }),
    )
    .max(24),
  languages: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().max(120),
        level: z.string().max(60).optional(),
      }),
    )
    .max(20),
  certifications: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().max(240),
        issuer: z.string().max(200).optional(),
        date: z.string().max(60).optional(),
      }),
    )
    .max(30),
  awards: z.array(z.string().max(400)).max(30),
  updatedAt: z.string().optional(),
  createdAt: z.string().optional(),
});

export const cvExportSchema = z.object({
  cv: cvDocumentSchema,
  format: z.enum(["docx", "pdf", "html"]),
});

export const coverLetterSchema = z.object({
  subject: z.string().max(300).optional(),
  body: z.string().min(1).max(20_000),
  company: z.string().max(200).optional(),
  jobTitle: z.string().max(200).optional(),
});

export const cvPackSchema = z.object({
  cv: cvDocumentSchema,
  letter: coverLetterSchema,
  format: z.enum(["pdf", "docx"]),
});

export const cvOutreachSchema = z.object({
  cv: cvDocumentSchema,
  mode: z.enum(["application-email", "follow-up"]),
  jobTitle: z.string().max(200).optional(),
  company: z.string().max(200).optional(),
  recipientName: z.string().max(120).optional(),
  interviewDate: z.string().max(80).optional(),
});

export const cvParseSchema = z.object({
  files: z
    .array(
      z.object({
        name: z.string().max(200),
        data: z.string().max(40_000_000),
      }),
    )
    .max(5),
  text: z.string().max(400_000).optional(),
  name: z.string().max(160).optional(),
});

export const cvJobSchema = z.object({
  cv: cvDocumentSchema,
  jobTitle: z.string().max(200).optional(),
  company: z.string().max(200).optional(),
  jobDescription: z.string().max(60_000),
});

export const cvSaveSchema = z.object({
  id: z.string().min(1).max(80).optional(),
  name: z.string().min(1).max(160),
  templateId: z.string().min(1).max(60),
  cv: cvDocumentSchema,
});

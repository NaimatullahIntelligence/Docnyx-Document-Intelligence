import { parseCvText, analyseCv } from "../src/lib/cv/analysis";
import { createEmptyCv } from "../src/lib/cv/model";
import { renderCvHtml } from "../src/lib/cv/render";
import { exportCv } from "../src/lib/cv/export";
import { buildApplicationPack, renderCoverLetterText } from "../src/lib/cv/pack";
import { buildApplicationEmail, buildFollowUpEmail, outreachToPlainText } from "../src/lib/cv/outreach";
import {
  COUNTRY_PACKS,
  atsNotesFor,
  getCountryPack,
  paperLabel,
  paperPoints,
  paperSizeForCountry,
} from "../src/lib/cv/countries";
import { matchJob } from "../src/lib/cv/job-match";
import { atsAudit } from "../src/lib/cv/ats";
import { contentIdeas, findJobFamily, GENERIC_BULLETS, JOB_FAMILIES } from "../src/lib/cv/content-library";
import { buildInterviewPrep } from "../src/lib/cv/interview";
import { CV_TEMPLATES } from "../src/lib/cv/templates";
import {
  buildCountrySampleCv,
  getCountryTemplate,
  REQUIRED_COUNTRY_CODES,
} from "../src/lib/cv/country-templates";
import { createCanvas } from "@napi-rs/canvas";
import { PDFName } from "pdf-lib";

const SAMPLE = `Amina Haddad
Senior Data Engineer
amina.haddad@example.com | +44 7700 900123 | London, United Kingdom
linkedin.com/in/aminahaddad

PROFESSIONAL SUMMARY
Data engineer with seven years building streaming pipelines in Python and AWS.

EXPERIENCE
Senior Data Engineer | Northwind Analytics | 2021 - 2024
- Led migration of 400TB batch warehouse to Kafka and dbt, cutting pipeline runtime by 62%
- Built CI/CD for ingestion with Airflow and Terraform, reducing failed runs from 30 per week to 2
- Responsible for on-call for the ingestion platform serving 40 internal teams

Data Engineer | Helix Retail | 2019 - 2021
- Designed PySpark pipelines processing 12M events per day
- Helped to maintain the Airflow orchestration platform

EDUCATION
MSc Data Engineering, Imperial College London, 2019
BSc Mathematics, University of Manchester, 2018

SKILLS
Languages: Python, SQL, Scala
Infrastructure: AWS, Terraform, Docker, Kafka
`;

const parsed = parseCvText(SAMPLE, "Amina CV");
console.log("parse confidence:", parsed.confidence);
console.log("notes:", parsed.notes);
console.log("name:", parsed.cv.contact.fullName);
console.log("email:", parsed.cv.contact.email);
console.log("phone:", parsed.cv.contact.phone);
console.log("roles:", parsed.cv.experience.length, parsed.cv.experience.map((item) => `${item.role} @ ${item.company} ${item.start}-${item.end}`));
console.log("bullets:", parsed.cv.experience[0]?.bullets.length);
console.log("education:", parsed.cv.education.map((item) => `${item.degree} @ ${item.institution}`));
console.log("skills:", parsed.cv.skills.map((group) => `${group.label}: ${group.items.length}`));
console.log("summary length:", parsed.cv.summary.length);

const analysis = analyseCv(parsed.cv);
console.log("score:", analysis.score);
console.log("findings:", analysis.findings.map((finding) => `${finding.severity}: ${finding.title}`));

const job = `Senior Data Engineer
About the role
You will build streaming data pipelines in Python and AWS.

Requirements
- 5+ years of experience with Python and SQL
- Production experience with Kafka and Airflow
- Infrastructure as code with Terraform on AWS
- Strong stakeholder communication skills
`;
const match = matchJob(parsed.cv, { title: "Senior Data Engineer", text: job });
console.log("match score:", match.score);
console.log("matched:", match.matchedKeywords.slice(0, 12));
console.log("missing:", match.missingKeywords.slice(0, 12));

// 1B — deterministic ATS audit with keyword coverage, format risks and country notes.
const ats = atsAudit(parsed.cv, { jobDescription: job, country: "GB" });
if (ats.score <= 0 || ats.score > 100) throw new Error(`ATS score out of range: ${ats.score}`);
if (!ats.keywordCoverage || ats.keywordCoverage.total === 0) {
  throw new Error("ATS audit did not compute keyword coverage from the job description");
}
if (!ats.keywordCoverage.matched.includes("python")) {
  throw new Error(`ATS keyword coverage missed python: ${ats.keywordCoverage.matched.join(", ")}`);
}
for (const id of ["contact", "sections", "dates", "bullet-coverage", "quantified", "clarity", "keywords", "format"]) {
  if (!ats.checks.some((check) => check.id === id)) throw new Error(`ATS audit is missing the ${id} check`);
}
if (ats.quantified.withMetric === 0) throw new Error("ATS audit counted no quantified bullets");
if (!ats.countryNotes.length) throw new Error("ATS audit returned no country notes");
if (!ats.suggestions.familyAr) throw new Error("ATS content ideas should include the Arabic family label");
if (!ats.suggestions.summariesAr.some(Boolean) || !ats.suggestions.bulletsAr.some(Boolean)) {
  throw new Error("ATS content ideas should include Arabic summaries and bullets");
}
if (ats.suggestions.bulletsAr.length !== ats.suggestions.bullets.length) {
  throw new Error("Arabic and English bullet suggestions should stay aligned");
}

const blankAts = atsAudit(createEmptyCv("Blank CV"));
if (blankAts.score >= ats.score) {
  throw new Error(`blank CV ATS score (${blankAts.score}) should be below the populated CV (${ats.score})`);
}
if (!blankAts.sections.missing.includes("experience")) {
  throw new Error("blank CV should report missing experience");
}

// 1B — content library is deterministic, bilingual and role-aware.
if (findJobFamily("Senior Data Engineer")?.id !== "data-analytics") {
  throw new Error("content library did not map a data role to the analytics family");
}
const nurseIdeas = contentIdeas("Registered Nurse");
if (nurseIdeas.family?.id !== "healthcare-nursing") {
  throw new Error("content library did not map a nursing role to healthcare");
}
if (!nurseIdeas.bullets.some((bullet) => bullet.ar)) {
  throw new Error("nursing bullet ideas should include Arabic");
}
const genericIdeas = contentIdeas("Space Archaeologist");
if (genericIdeas.family !== null || genericIdeas.bullets.length === 0) {
  throw new Error("unknown roles should fall back to generic bullet templates");
}
if (!JOB_FAMILIES.every((family) => family.labelAr && family.bullets.length >= 4)) {
  throw new Error("every job family needs an Arabic label and at least four bullets");
}
if (!JOB_FAMILIES.every((family) => family.bullets.every((bullet) => bullet.ar))) {
  throw new Error("every job-family bullet should have an Arabic variant");
}
if (!GENERIC_BULLETS.every((bullet) => bullet.ar)) {
  throw new Error("every generic bullet should have an Arabic variant");
}
if (!atsNotesFor("SA").some((note) => /iqama|saudi/i.test(note))) {
  throw new Error("Saudi ATS notes should mention iqama/Saudi conventions");
}
if (!atsNotesFor("US").some((note) => /photo/i.test(note))) {
  throw new Error("US ATS notes should mention the photo convention");
}
for (const pack of COUNTRY_PACKS) {
  if (!atsNotesFor(pack.code).length) throw new Error(`no ATS notes for ${pack.code}`);
}
console.log(
  `ats ops: score ${ats.score}%, keywords ${ats.keywordCoverage.matched.length}/${ats.keywordCoverage.total}, quantified ${ats.quantified.withMetric}/${ats.quantified.bullets}; content families ${JOB_FAMILIES.length}`,
);

const prep = buildInterviewPrep(parsed.cv, {
  title: "Senior Data Engineer",
  company: "Example Co",
  text: job,
});
if (prep.questions.length === 0) throw new Error("Interview prep produced no questions");
console.log("interview questions:", prep.questions.length, "groups:", [...new Set(prep.questions.map((q) => q.group))]);

for (const template of CV_TEMPLATES) {
  const cv = { ...parsed.cv, templateId: template.id, id: "smoke" };
  const html = renderCvHtml(cv);
  if (!html.includes("Amina Haddad")) throw new Error(`Preview missing the name for ${template.id}`);
  for (const format of ["docx", "pdf"] as const) {
    const output = await exportCv(cv, format);
    if (output.data.byteLength < 500) throw new Error(`${template.id}/${format} produced an empty file`);
  }
  console.log("rendered", template.id, "ok");
}

const empty = createEmptyCv();
const emptyAnalysis = analyseCv(empty);
console.log("empty score:", emptyAnalysis.score, "findings:", emptyAnalysis.findings.length);

const letter = {
  subject: "Application for Senior Data Engineer",
  company: "Example Co",
  jobTitle: "Senior Data Engineer",
  body: "Dear Hiring Team,\n\nI am writing to apply for the Senior Data Engineer role. My work with Kafka and Airflow matches the requirements.\n\nKind regards,",
};

const letterText = renderCoverLetterText(parsed.cv, letter);
if (!letterText.includes("Subject: Application for Senior Data Engineer")) {
  throw new Error("Cover letter text is missing its subject");
}
if (!letterText.includes("Amina Haddad")) {
  throw new Error("Cover letter text is missing the candidate name");
}

const JSZip = (await import("jszip")).default;
for (const format of ["pdf", "docx"] as const) {
  const pack = await buildApplicationPack(parsed.cv, letter, format);
  if (pack.mime !== "application/zip") throw new Error(`pack/${format} did not return a zip`);
  if (!pack.name.endsWith("-application-pack.zip")) throw new Error(`pack/${format} has an unexpected name`);
  const zip = await JSZip.loadAsync(pack.data);
  const names = Object.keys(zip.files).filter((name) => !zip.files[name].dir);
  const cvEntry = names.find((name) => name.endsWith(`cv.${format}`));
  const letterEntry = names.find((name) => name.endsWith(`cover-letter.${format}`));
  const textEntry = names.find((name) => name.endsWith("cover-letter.txt"));
  if (!cvEntry || !letterEntry || !textEntry) {
    throw new Error(`pack/${format} is missing a file: ${names.join(", ")}`);
  }
  const cvBytes = await zip.file(cvEntry)!.async("uint8array");
  if (cvBytes.byteLength < 500) throw new Error(`pack/${format} CV is empty`);
  const text = await zip.file(textEntry)!.async("string");
  if (!text.includes("Dear Hiring Team")) throw new Error(`pack/${format} text letter is empty`);
  console.log("application pack", format, "ok:", names.join(", "));
}

const email = buildApplicationEmail(parsed.cv, {
  jobTitle: "Senior Data Engineer",
  company: "Example Co",
  recipientName: "Priya Nair",
});
if (!email.subject.startsWith("Application: Senior Data Engineer")) {
  throw new Error(`application email has the wrong subject: ${email.subject}`);
}
if (!email.body.includes("Dear Priya Nair")) throw new Error("application email greeting is missing");
if (!email.body.includes("the Senior Data Engineer position at Example Co")) {
  throw new Error("application email does not name the role and company");
}
if (!email.body.includes("reducing failed runs from 30 per week to 2")) {
  throw new Error("application email does not reuse a quantified CV achievement");
}
if (!email.body.includes("Amina Haddad")) throw new Error("application email is missing the sign-off");
if (email.notes.some((note) => note.includes("no quantified achievement"))) {
  throw new Error("application email wrongly claims there is no quantified achievement");
}
if (!outreachToPlainText(email).startsWith(email.subject)) {
  throw new Error("plain-text outreach does not start with the subject");
}
console.log("application email ok:", email.subject);

const anonymous = buildApplicationEmail(parsed.cv, {});
if (anonymous.subject !== "Application for the advertised position") {
  throw new Error(`application email without a role has the wrong subject: ${anonymous.subject}`);
}
if (!anonymous.notes.some((note) => note.includes("No job title was provided"))) {
  throw new Error("application email does not flag the missing job title");
}

const followUp = buildFollowUpEmail(parsed.cv, { jobTitle: "Senior Data Engineer" });
if (!followUp.subject.includes("Following up")) throw new Error("follow-up has the wrong subject");
if (followUp.body.includes("meet with me")) {
  throw new Error("follow-up invents an interview when no date was provided");
}
if (!followUp.notes.some((note) => note.includes("No interview date"))) {
  throw new Error("follow-up does not flag the missing interview date");
}

const interviewFollowUp = buildFollowUpEmail(parsed.cv, {
  jobTitle: "Senior Data Engineer",
  company: "Example Co",
  interviewDate: "12 March 2026",
});
if (!interviewFollowUp.body.includes("12 March 2026")) {
  throw new Error("follow-up does not reference the supplied interview date");
}
console.log("follow-up ok:", followUp.subject);

const codes = new Set(COUNTRY_PACKS.map((pack) => pack.code));
if (codes.size !== COUNTRY_PACKS.length) throw new Error("country pack codes are not unique");
if (getCountryPack("US").paper !== "letter") throw new Error("US pack should use Letter paper");
if (getCountryPack("GB").paper !== "a4") throw new Error("UK pack should use A4 paper");
if (paperSizeForCountry(undefined) !== "a4") throw new Error("the default pack should use A4");
if (getCountryPack("ZZ").code !== "INT") throw new Error("an unknown code should fall back to the neutral pack");
const [letterW, letterH] = paperPoints("letter");
if (letterW !== 612 || letterH !== 792) throw new Error("Letter points are wrong");
console.log("country packs ok:", COUNTRY_PACKS.length, "packs;", paperLabel(getCountryPack("US").paper));

const usCv = { ...parsed.cv, country: "US", id: "smoke-us" };
const usPdf = await exportCv(usCv, "pdf");
const { PDFDocument } = await import("pdf-lib");
const usDoc = await PDFDocument.load(usPdf.data);
const usSize = usDoc.getPages()[0].getSize();
if (Math.round(usSize.width) !== 612 || Math.round(usSize.height) !== 792) {
  throw new Error(`US CV PDF is not Letter-sized: ${usSize.width}x${usSize.height}`);
}
const a4Doc = await PDFDocument.load((await exportCv({ ...parsed.cv, country: "GB" }, "pdf")).data);
const a4Size = a4Doc.getPages()[0].getSize();
if (Math.round(a4Size.width) !== 595 || Math.round(a4Size.height) !== 842) {
  throw new Error(`UK CV PDF is not A4-sized: ${a4Size.width}x${a4Size.height}`);
}
if (!renderCvHtml(usCv).includes("215.9mm")) throw new Error("US HTML does not use Letter width");
if (!renderCvHtml({ ...parsed.cv, country: "GB" }).includes("210mm")) throw new Error("UK HTML does not use A4 width");
console.log("country paper sizes: Letter", `${Math.round(usSize.width)}x${Math.round(usSize.height)}`, "· A4", `${Math.round(a4Size.width)}x${Math.round(a4Size.height)}`);

// --- Country templates: render + export fidelity ---------------------------

const A4_CODES = ["SA", "QA", "GB", "DE", "PK"];
for (const code of A4_CODES) {
  const sample = buildCountrySampleCv(code);
  const pdf = await exportCv(sample, "pdf");
  const size = (await PDFDocument.load(pdf.data)).getPages()[0].getSize();
  if (Math.round(size.width) !== 595 || Math.round(size.height) !== 842) {
    throw new Error(`${code} CV PDF is not A4: ${size.width}x${size.height}`);
  }
  const docx = await exportCv(sample, "docx");
  if (docx.data.byteLength < 500) throw new Error(`${code} DOCX is empty`);
}

// US stays on Letter paper.
{
  const sample = buildCountrySampleCv("US");
  const size = (await PDFDocument.load((await exportCv(sample, "pdf")).data)).getPages()[0].getSize();
  if (Math.round(size.width) !== 612 || Math.round(size.height) !== 792) {
    throw new Error(`US CV PDF is not Letter: ${size.width}x${size.height}`);
  }
}

// Personal details: expected in the Gulf and South-Asia packs, absent in GB/US.
const saHtml = renderCvHtml(buildCountrySampleCv("SA"));
const qaHtml = renderCvHtml(buildCountrySampleCv("QA"));
const gbHtml = renderCvHtml(buildCountrySampleCv("GB"));
const usHtml = renderCvHtml(buildCountrySampleCv("US"));
const deHtml = renderCvHtml(buildCountrySampleCv("DE"));
const pkHtml = renderCvHtml(buildCountrySampleCv("PK"));

const headingPattern = (label: string) => new RegExp(`>${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}</h2>`, "i");
const hasHeading = (html: string, label: string) => headingPattern(label).test(html);
const headingPos = (html: string, label: string) => html.search(headingPattern(label));

if (!hasHeading(saHtml, "Personal details") || !saHtml.includes("Iqama / transferable status")) {
  throw new Error("SA CV should show personal details including iqama status");
}
if (!saHtml.includes(getCountryTemplate("SA").accent)) {
  throw new Error("SA CV HTML does not use the country template accent");
}
if (!hasHeading(qaHtml, "Personal details") || qaHtml.includes("Iqama / transferable status")) {
  throw new Error("QA CV should show personal details but not an iqama row");
}
if (hasHeading(gbHtml, "Personal details")) throw new Error("GB CV should not show a personal-details block");
if (hasHeading(usHtml, "Personal details")) throw new Error("US CV should not show a personal-details block");
if (!hasHeading(deHtml, "Personal details")) throw new Error("DE CV should show personal details");

// Photo placeholder: present when the country pack expects a photo.
if (!saHtml.includes('class="cv-photo') || !qaHtml.includes('class="cv-photo') || !deHtml.includes('class="cv-photo') || !pkHtml.includes('class="cv-photo')) {
  throw new Error("Photo-expecting country CVs are missing the photo placeholder");
}
if (!saHtml.includes("width:30mm")) throw new Error("SA photo placeholder has the wrong width");
if (usHtml.includes('class="cv-photo') || gbHtml.includes('class="cv-photo')) {
  throw new Error("GB/US CVs should not render a photo placeholder");
}

// Section order: the US profile puts skills before education; GB puts education first.
if (headingPos(usHtml, "Skills") > headingPos(usHtml, "Education")) {
  throw new Error("US CV should order Skills before Education");
}
if (headingPos(gbHtml, "Education") > headingPos(gbHtml, "Skills")) {
  throw new Error("GB CV should order Education before Skills");
}

// Arabic headings appear in HTML only, and only when requested.
const saArabic = { ...buildCountrySampleCv("SA"), headingLanguage: "ar" as const };
const saArHtml = renderCvHtml(saArabic);
if (!saArHtml.includes("الخبرة العملية")) throw new Error("Arabic headings are missing from the SA HTML");
if (!saArHtml.includes('dir="rtl"')) throw new Error("Arabic-heading HTML should be right-to-left");
if (saHtml.includes("الخبرة العملية")) throw new Error("English SA HTML should not contain Arabic headings");
// The PDF engine has no Arabic fonts: it must still export (English headings) without throwing.
if ((await exportCv(saArabic, "pdf")).data.byteLength < 500) {
  throw new Error("Arabic-heading SA PDF export produced an empty file");
}
// DOCX can carry Arabic headings.
if ((await exportCv(saArabic, "docx")).data.byteLength < 500) {
  throw new Error("Arabic-heading SA DOCX export produced an empty file");
}

// Every shipped country renders a populated preview.
let renderedCountries = 0;
for (const code of REQUIRED_COUNTRY_CODES) {
  const sample = buildCountrySampleCv(code);
  const html = renderCvHtml(sample);
  if (!html.includes("cv-page") || !html.includes(sample.contact.fullName)) {
    throw new Error(`${code} CV HTML is missing its page or name`);
  }
  renderedCountries += 1;
}
console.log("country templates ok:", renderedCountries, "required codes; personal/photo/order checks passed");

// --- Photo upload: embeds in exports; absent by default for photo-avoid markets ---
const photoCanvas = createCanvas(120, 160);
const photoCtx = photoCanvas.getContext("2d");
photoCtx.fillStyle = "#0f766e";
photoCtx.fillRect(0, 0, 120, 160);
photoCtx.fillStyle = "#ffffff";
photoCtx.beginPath();
photoCtx.arc(60, 60, 26, 0, Math.PI * 2);
photoCtx.fill();
const photoDataUrl = `data:image/jpeg;base64,${Buffer.from(await photoCanvas.encode("jpeg", 90)).toString("base64")}`;
const PHOTO = { dataUrl: photoDataUrl, width: 120, height: 160 };

const pdfHasImage = (doc: Awaited<ReturnType<typeof PDFDocument.load>>) =>
  doc.context.enumerateIndirectObjects().some(([, obj]) => {
    const dict = (obj as { dict?: { get?: (name: unknown) => { toString(): string } } }).dict;
    return dict?.get?.(PDFName.of("Subtype"))?.toString() === "/Image";
  });

const JSZipPhoto = (await import("jszip")).default;
const docxMedia = async (bytes: Uint8Array) => {
  const zip = await JSZipPhoto.loadAsync(bytes);
  return Object.keys(zip.files).filter((name) => name.startsWith("word/media/") && !zip.files[name].dir);
};

// Photo-expecting markets embed the image in HTML, DOCX and PDF.
for (const code of ["SA", "DE"]) {
  const cv = { ...buildCountrySampleCv(code), photo: PHOTO };
  const html = renderCvHtml(cv);
  if (!html.includes('<img class="cv-photo') || !html.includes("data:image/jpeg")) {
    throw new Error(`${code} CV with a photo should embed an <img> in the slot`);
  }
  if ((await docxMedia((await exportCv(cv, "docx")).data)).length === 0) {
    throw new Error(`${code} CV DOCX with a photo should embed an image`);
  }
  if (!pdfHasImage(await PDFDocument.load((await exportCv(cv, "pdf")).data))) {
    throw new Error(`${code} CV PDF with a photo should embed an image`);
  }
}

// Without an uploaded photo, photo templates show a silhouette placeholder.
const silhouetteHtml = renderCvHtml(buildCountrySampleCv("SA"));
if (!silhouetteHtml.includes('class="cv-photo placeholder"') || !silhouetteHtml.includes("<svg")) {
  throw new Error("Photo templates should render a silhouette placeholder when no photo is set");
}

// US/UK/CA: no slot by default, at every export layer.
for (const code of ["US", "GB", "CA"]) {
  const cv = buildCountrySampleCv(code);
  if (renderCvHtml(cv).includes('class="cv-photo')) {
    throw new Error(`${code} default CV should have no photo slot`);
  }
  if ((await docxMedia((await exportCv(cv, "docx")).data)).length > 0) {
    throw new Error(`${code} default DOCX should not embed a photo`);
  }
  if (pdfHasImage(await PDFDocument.load((await exportCv(cv, "pdf")).data))) {
    throw new Error(`${code} default PDF should not embed a photo`);
  }
}

// But an explicit opt-in on a photo-avoid market does render it.
const usOptIn = renderCvHtml({ ...buildCountrySampleCv("US"), photoEnabled: true, photo: PHOTO });
if (!usOptIn.includes('<img class="cv-photo')) {
  throw new Error("US CV should render a photo when explicitly enabled");
}
console.log("photo export ok: SA/DE embed images; US/GB/CA omit by default; opt-in works");


// --- Stage 7I: Arabic headings, empty/missing fields ---
const arabicCv = { ...buildCountrySampleCv("SA"), headingLanguage: "ar" as const, id: "smoke-ar" };
const arabicHtml = renderCvHtml(arabicCv);
if (!arabicHtml.includes('lang="ar"') || !arabicHtml.includes('dir="rtl"')) {
  throw new Error("Arabic-heading CV must render lang=ar dir=rtl");
}
if (!/[\u0600-\u06FF]/.test(arabicHtml)) throw new Error("Arabic headings missing");
const emptyHtml = renderCvHtml(empty);
if (emptyHtml.includes("undefined") || emptyHtml.includes("[object")) {
  throw new Error("empty CV HTML must not leak undefined/object");
}
for (const format of ["docx", "pdf"] as const) {
  const output = await exportCv(empty, format);
  if (output.data.byteLength < 500) throw new Error(`empty CV ${format} export too small`);
}
const sparse = { ...createEmptyCv(), contact: { ...createEmptyCv().contact, fullName: "Sparse Name" } };
const sparseHtml = renderCvHtml(sparse);
if (!sparseHtml.includes("Sparse Name") || sparseHtml.includes("undefined")) {
  throw new Error("sparse CV must render name without undefined leaks");
}
console.log("cv 7I: Arabic rtl headings, empty/sparse exports valid, no undefined leaks");

// --- Stage 8M: generic templates Arabic headings ---
{
  const { CV_TEMPLATES } = await import("../src/lib/cv/templates");
  for (const template of CV_TEMPLATES) {
    if (!template.headingsAr?.summary || !/[\u0600-\u06FF]/.test(template.headingsAr.summary)) {
      throw new Error(`generic template ${template.id} missing Arabic headings`);
    }
  }
  const genericArabic = { ...createEmptyCv(), templateId: CV_TEMPLATES[0].id, headingLanguage: "ar" as const, summary: "Experienced engineer.", contact: { fullName: "Generic Arabic" } };
  const genericHtml = renderCvHtml(genericArabic);
  if (!genericHtml.includes('lang="ar"') || !genericHtml.includes('dir="rtl"')) {
    throw new Error("generic template Arabic headings must render lang=ar dir=rtl");
  }
  if (!genericHtml.includes(CV_TEMPLATES[0].headingsAr!.summary!)) {
    throw new Error("generic template Arabic summary heading missing");
  }
  console.log(`cv 8M: all ${CV_TEMPLATES.length} generic templates carry Arabic headings, rtl render ok`);
}

// --- Country templates: complete sections incl. projects + draft migration ---
{
  const { COUNTRY_TEMPLATES, applyCountryToCv } = await import("../src/lib/cv/country-templates");
  const { ensureAllSections, SECTION_KINDS } = await import("../src/lib/cv/model");
  const allKinds = SECTION_KINDS.map((s) => s.kind).sort().join(",");
  for (const template of COUNTRY_TEMPLATES) {
    if ([...template.sectionOrder].sort().join(",") !== allKinds) {
      throw new Error(`country template ${template.code} section order incomplete: ${template.sectionOrder}`);
    }
  }
  // Saudi/Qatar/Malaysia explicitly carry projects.
  for (const code of ["SA", "QA", "MY"]) {
    const template = COUNTRY_TEMPLATES.find((t) => t.code === code);
    if (!template?.sectionOrder.includes("projects")) throw new Error(`${code} template missing projects section`);
  }
  // Old draft without a projects section gains it on country apply + migrate,
  // and the project content renders in preview HTML and PDF export.
  const oldDraft = {
    ...createEmptyCv(),
    contact: { fullName: "Old Draft" },
    sections: createEmptyCv().sections.filter((s) => s.kind !== "projects"),
    projects: [{ id: "p1", name: "Docnyx Pipeline", detail: "Document OS", bullets: ["Built intake"] }],
  };
  const migrated = ensureAllSections(oldDraft);
  if (!migrated.sections.some((s) => s.kind === "projects" && s.visible)) throw new Error("migration must add visible projects section");
  const saudi = applyCountryToCv(oldDraft, "SA");
  if (!saudi.sections.some((s) => s.kind === "projects" && s.visible)) throw new Error("applying Saudi template must add projects section");
  const html = renderCvHtml(saudi);
  if (!/projects/i.test(html) || !html.includes("Docnyx Pipeline")) throw new Error("projects must render in preview");
  const pdf = await exportCv(saudi, "pdf");
  if (pdf.data.byteLength < 500) throw new Error("projects CV pdf export too small");
  // Empty projects section does not harm an old CV.
  const emptyProjects = ensureAllSections({ ...oldDraft, projects: [] });
  if (renderCvHtml(emptyProjects).includes("Docnyx Pipeline")) throw new Error("empty projects must not render content");
  console.log(`cv projects: all ${COUNTRY_TEMPLATES.length} country templates complete incl. projects, old-draft migration + render/pdf ok`);
}

// --- Work Experience fields + Roles & Responsibilities section ---
{
  const { applyCountryToCv } = await import("../src/lib/cv/country-templates");
  const { ensureAllSections } = await import("../src/lib/cv/model");
  const legacy = {
    ...createEmptyCv(),
    contact: { fullName: "Legacy Engineer" },
    sections: createEmptyCv().sections.filter((s) => s.kind !== "responsibilities"),
    experience: [{
      id: "e1", role: "Senior Engineer", company: "Acme Gulf", project: "Docnyx Pipeline",
      client: "Ministry Client", start: "2022", end: "Present",
      bullets: ["Led document intake", "Cut processing time"],
    }],
    responsibilities: [],
  };
  const migrated = ensureAllSections(legacy);
  if (migrated.experience[0].bullets.length !== 0) throw new Error("experience description must move out");
  if (!migrated.responsibilities.some((r) => r.bullets.includes("Led document intake"))) throw new Error("legacy bullets must land in responsibilities");
  if (!migrated.sections.some((s) => s.kind === "responsibilities" && s.visible)) throw new Error("responsibilities section must be added visible");
  const saudi = applyCountryToCv(migrated, "SA");
  const html = renderCvHtml(saudi);
  for (const needle of ["Senior Engineer", "Acme Gulf", "Project: Docnyx Pipeline", "Client: Ministry Client", "Led document intake"]) {
    if (!html.includes(needle)) throw new Error(`render missing ${needle}`);
  }
  if (!/roles (&amp;|&|and) responsibilities/i.test(html)) throw new Error("responsibilities heading missing in render");
  const arabic = renderCvHtml({ ...saudi, headingLanguage: "ar" as const });
  if (!arabic.includes("الأدوار والمسؤوليات")) throw new Error("Arabic responsibilities heading missing");
  const pdf = await exportCv(saudi, "pdf");
  if (pdf.data.byteLength < 500) throw new Error("responsibilities CV pdf export too small");
  console.log("cv responsibilities: experience fields Company/Project/Client/Designation/Date, legacy bullets migrated, EN+AR render/pdf ok");
}

// Multi-page CV: 5-8 page Saudi-style CV must paginate in PDF with no
// section cut, and print CSS must keep headings/entries from splitting.
{
  const long = createEmptyCv();
  long.contact = { fullName: "Long Career Engineer" };
  long.experience = Array.from({ length: 12 }, (_, i) => ({
    id: `exp-${i}`, role: `Engineer Level ${i + 1}`, company: `Company ${i + 1}`,
    project: `Project ${i + 1}`, client: `Client ${i + 1}`,
    start: `${2000 + i}`, end: `${2001 + i}`, bullets: [],
  }));
  long.responsibilities = Array.from({ length: 12 }, (_, i) => ({
    id: `resp-${i}`, heading: `Engineer Level ${i + 1} · Company ${i + 1}`,
    bullets: Array.from({ length: 9 }, (_, j) => `Responsibility ${j + 1} for project ${i + 1} covering document intake, classification, extraction and delivery quality checks.`),
  }));
  long.projects = Array.from({ length: 8 }, (_, i) => ({
    id: `proj-${i}`, name: `Flagship Project ${i + 1}`,
    detail: "Delivered a document intelligence pipeline for Arabic and English records with measurable quality gates.",
    bullets: ["Arabic and English intake", "Quality gates on every batch"],
  }));
  long.awards = ["Final Section Award Marker — Gulf Engineering Society, 2025"];
  long.sections = long.sections.map((section) => section.kind === "awards" ? { ...section, visible: true } : section);
  const pdf = await exportCv(long, "pdf");
  const { PDFDocument } = await import("pdf-lib");
  const loaded = await PDFDocument.load(pdf.data);
  const pageCount = loaded.getPageCount();
  if (pageCount < 3) throw new Error(`long CV must paginate, got ${pageCount} page(s)`);
  const { extractPdf } = await import("../src/lib/pdf/extract");
  const extracted = await extractPdf(pdf.data);
  const pdfText = extracted.pages.map((page) => page.text).join("\n");
  for (const needle of ["Engineer Level 12", "Flagship Project 8", "Final Section Award Marker", `Page ${pageCount} of ${pageCount}`]) {
    if (!pdfText.includes(needle)) throw new Error(`multi-page pdf cut content: ${needle}`);
  }
  const html = renderCvHtml(long);
  for (const needle of ["break-after: avoid", "break-inside: avoid", "Final Section Award Marker"]) {
    if (!html.includes(needle)) throw new Error(`print css/render missing ${needle}`);
  }
  console.log(`cv multi-page: ${pageCount}-page pdf, no section cut, page footer + print break rules ok`);
}

// Optional skills sections: full-line, hidden when empty, all templates.
{
  const cv = createEmptyCv();
  cv.contact = { fullName: "Skills Engineer" };
  const emptyHtml = renderCvHtml(cv);
  for (const heading of ["Computer Skills", "Technical Skills", "Skills &amp; Competencies"]) {
    if (emptyHtml.includes(heading)) throw new Error(`empty ${heading} must stay hidden`);
  }
  cv.computerSkills = "MS Office, Windows, AutoCAD, SAP";
  cv.technicalSkills = "Document control, OCR pipelines, QA/QC";
  cv.skillsCompetencies = "Team leadership, reporting, client coordination";
  const html = renderCvHtml(cv);
  for (const needle of ["Computer Skills", "MS Office, Windows, AutoCAD, SAP", "Technical Skills", "Document control, OCR pipelines, QA/QC", "Team leadership, reporting, client coordination"]) {
    if (!html.toLowerCase().includes(needle.toLowerCase())) throw new Error(`skills section missing ${needle}`);
  }
  const arabic = renderCvHtml({ ...cv, headingLanguage: "ar" as const });
  for (const needle of ["مهارات الحاسوب", "المهارات التقنية", "المهارات والكفاءات"]) {
    if (!arabic.includes(needle)) throw new Error(`Arabic skills heading missing ${needle}`);
  }
  const { COUNTRY_TEMPLATES } = await import("../src/lib/cv/country-templates");
  for (const template of COUNTRY_TEMPLATES) {
    for (const kind of ["computerSkills", "technicalSkills", "skillsCompetencies"] as const) {
      if (!template.sectionOrder.includes(kind)) throw new Error(`${template.code} template missing ${kind}`);
    }
  }
  const pdf = await exportCv(cv, "pdf");
  if (pdf.data.byteLength < 500) throw new Error("skills CV pdf export too small");
  console.log("cv skills sections: computer/technical/competencies optional full-line, hidden empty, EN+AR, all country templates ok");
}

// Saudi structure: Career Objective, Academic Qualification, Professional
// Experience, Declaration, Iqama No/Status + Location personal fields.
{
  const { applyCountryToCv } = await import("../src/lib/cv/country-templates");
  const cv = createEmptyCv();
  cv.contact = { fullName: "Saudi Structure Engineer" };
  cv.objective = "To contribute document-control expertise to a leading Saudi project.";
  cv.education = [{ id: "ed-1", degree: "BSc Computer Science", institution: "Example University", start: "2014", end: "2018" }];
  cv.experience = [{ id: "ex-1", role: "Document Controller", company: "Example Co", project: "Metro Project", client: "Example Client", start: "2020", end: "Present", bullets: [] }];
  cv.declaration = "I hereby declare that the above information is true to the best of my knowledge.";
  cv.personalDetails = { nationality: "Example", iqamaStatus: "Transferable", iqamaNumber: "2xxxxxxxxx", location: "Jubail" };
  const saudi = applyCountryToCv(cv, "SA");
  const html = renderCvHtml(saudi);
  for (const needle of ["Career Objective", "Academic Qualification", "Professional Experience", "Declaration", "Iqama No", "Jubail"]) {
    if (!html.toLowerCase().includes(needle.toLowerCase())) throw new Error(`Saudi structure missing ${needle}`);
  }
  const empty = renderCvHtml(createEmptyCv());
  if (empty.toLowerCase().includes("career objective")) throw new Error("empty objective must stay hidden");
  const pdf = await exportCv(saudi, "pdf");
  if (pdf.data.byteLength < 500) throw new Error("Saudi structure pdf export too small");
  console.log("cv saudi structure: objective/academic/professional/declaration/iqama/location ok, empty hidden");
}

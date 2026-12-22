import { parseCvText, analyseCv } from "../src/lib/cv/analysis";
import { createEmptyCv } from "../src/lib/cv/model";
import { renderCvHtml } from "../src/lib/cv/render";
import { exportCv } from "../src/lib/cv/export";
import { buildApplicationPack, renderCoverLetterText } from "../src/lib/cv/pack";
import { matchJob } from "../src/lib/cv/job-match";
import { buildInterviewPrep } from "../src/lib/cv/interview";
import { CV_TEMPLATES } from "../src/lib/cv/templates";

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

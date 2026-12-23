import { getCvTemplate, type CvTemplate } from "./templates";
import { paperMillimetres, paperSizeForCountry } from "./countries";
import { visibleSections, type CvDocument, type CvSectionKind } from "./model";

export type CvBlock =
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "bullets"; items: string[] }
  | { type: "entry"; title: string; meta?: string; subtitle?: string; detail?: string; bullets?: string[]; link?: string }
  | { type: "skillGroups"; groups: { label: string; items: string[] }[] }
  | { type: "inline"; label: string; items: string[] }
  | { type: "rule" };

export type CvOutline = {
  contact: string[];
  blocks: CvBlock[];
  sidebar: CvBlock[];
};

function dateRange(start?: string, end?: string): string | undefined {
  if (!start && !end) return undefined;
  return [start ?? "", end ?? "Present"].filter(Boolean).join(" – ");
}

function isSidebarKind(kind: CvSectionKind): boolean {
  return kind === "skills" || kind === "languages";
}

function sectionBlocks(cv: CvDocument, kind: CvSectionKind): CvBlock[] {
  switch (kind) {
    case "summary":
      return cv.summary.trim() ? [{ type: "paragraph", text: cv.summary.trim() }] : [];
    case "experience":
      return cv.experience.map((item) => ({
        type: "entry" as const,
        title: item.role,
        subtitle: item.company,
        meta: [dateRange(item.start, item.end), item.location].filter(Boolean).join(" · ") || undefined,
        bullets: item.bullets.filter(Boolean),
      }));
    case "education":
      return cv.education.map((item) => ({
        type: "entry" as const,
        title: item.degree,
        subtitle: item.institution,
        meta: [dateRange(item.start, item.end), item.location].filter(Boolean).join(" · ") || undefined,
        detail: item.detail,
      }));
    case "projects":
      return cv.projects.map((item) => ({
        type: "entry" as const,
        title: item.name,
        link: item.link,
        detail: item.detail,
        bullets: item.bullets.filter(Boolean),
      }));
    case "certifications":
      return cv.certifications.map((item) => ({
        type: "entry" as const,
        title: item.name,
        subtitle: item.issuer,
        meta: item.date,
      }));
    case "awards":
      return cv.awards.filter(Boolean).map((award) => ({ type: "entry" as const, title: award }));
    case "skills":
      if (getCvTemplate(cv.templateId).flatSkills) {
        const items = cv.skills.flatMap((group) => group.items).filter(Boolean);
        return items.length ? [{ type: "inline", label: "Skills", items }] : [];
      }
      return cv.skills.length
        ? [{ type: "skillGroups", groups: cv.skills.filter((group) => group.items.length > 0).map((group) => ({ label: group.label, items: group.items })) }]
        : [];
    case "languages":
      return cv.languages.length
        ? [
            {
              type: "inline" as const,
              label: "Languages",
              items: cv.languages.map((item) => (item.level ? `${item.name} (${item.level})` : item.name)),
            },
          ]
        : [];
    default:
      return [];
  }
}

export function buildOutline(cv: CvDocument): CvOutline {
  const blocks: CvBlock[] = [];
  const sidebar: CvBlock[] = [];

  for (const section of visibleSections(cv)) {
    const sectionBlocksForKind = sectionBlocks(cv, section.kind);
    if (sectionBlocksForKind.length === 0) continue;
    const heading: CvBlock = { type: "heading", text: section.title };
    if (isSidebarKind(section.kind)) {
      sidebar.push(heading, ...sectionBlocksForKind);
    } else {
      blocks.push(heading, ...sectionBlocksForKind);
    }
  }

  const contact: string[] = [];
  const c = cv.contact;
  if (c.email) contact.push(c.email);
  if (c.phone) contact.push(c.phone);
  if (c.location) contact.push(c.location);
  if (c.website) contact.push(c.website);
  if (c.linkedin) contact.push(c.linkedin);

  return { contact, blocks, sidebar };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Renders the CV as a standalone HTML page used for the live preview and for print-to-PDF. */
export function renderCvHtml(cv: CvDocument, template: CvTemplate = getCvTemplate(cv.templateId)): string {
  const outline = buildOutline(cv);
  const headingText = (text: string) => {
    const value = template.headingCase === "upper" ? text.toUpperCase() : template.headingCase === "title" ? text : text;
    return `<h2 class="section-heading${template.headingRule ? " ruled" : ""}">${escapeHtml(value)}</h2>`;
  };

  const renderBlocks = (blocks: CvBlock[]) =>
    blocks
      .map((block) => {
        switch (block.type) {
          case "heading":
            return headingText(block.text);
          case "paragraph":
            return `<p class="body">${escapeHtml(block.text)}</p>`;
          case "bullets":
            return `<ul class="bullets">${block.items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
          case "entry": {
            const meta = block.meta ? `<span class="meta">${escapeHtml(block.meta)}</span>` : "";
            const subtitle = block.subtitle ? `<span class="subtitle">${escapeHtml(block.subtitle)}</span>` : "";
            const link = block.link ? ` <span class="link">${escapeHtml(block.link)}</span>` : "";
            const detail = block.detail ? `<p class="body">${escapeHtml(block.detail)}</p>` : "";
            const bullets = block.bullets?.length
              ? `<ul class="bullets">${block.bullets.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`
              : "";
            return `<div class="entry"><div class="entry-head"><span class="entry-title">${escapeHtml(block.title)}</span>${meta}</div>${subtitle}${link}${detail}${bullets}</div>`;
          }
          case "skillGroups":
            return `<dl class="skills">${block.groups
              .map(
                (group) =>
                  `<div class="skill-row"><dt>${escapeHtml(group.label)}</dt><dd>${group.items.map(escapeHtml).join(", ")}</dd></div>`,
              )
              .join("")}</dl>`;
          case "inline":
            return `<p class="body"><strong>${escapeHtml(block.label)}:</strong> ${block.items.map(escapeHtml).join(", ")}</p>`;
          default:
            return "";
        }
      })
      .join("\n");

  const header = `
  <header class="cv-header">
    <h1>${escapeHtml(cv.contact.fullName || "Your name")}</h1>
    ${cv.contact.title ? `<p class="cv-title">${escapeHtml(cv.contact.title)}</p>` : ""}
    ${outline.contact.length ? `<p class="cv-contact">${outline.contact.map(escapeHtml).join("  ·  ")}</p>` : ""}
  </header>`;

  const body =
    template.layout === "two"
      ? `<div class="cv-columns"><aside class="cv-sidebar">${renderBlocks(outline.sidebar)}</aside><main class="cv-main">${renderBlocks(outline.blocks)}</main></div>`
      : `<main class="cv-main single">${renderBlocks(outline.blocks)}</main>`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(cv.name)}</title>
<style>
  :root { --accent: ${template.accent}; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 32px;
    background: #f1f5f9;
    font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
    color: #111827;
    font-size: ${template.fontSize}pt;
    line-height: 1.45;
  }
  .cv-page {
    max-width: ${paperMillimetres(paperSizeForCountry(cv.country))[0]}mm;
    min-height: ${paperMillimetres(paperSizeForCountry(cv.country))[1]}mm;
    margin: 0 auto;
    padding: 16mm 15mm;
    background: #ffffff;
    box-shadow: 0 1px 3px rgba(0,0,0,.12);
  }
  .cv-header { margin-bottom: 14px; }
  .cv-header h1 { margin: 0; font-size: 22pt; letter-spacing: -0.01em; }
  .cv-title { margin: 2px 0 0; font-size: 11pt; color: #475569; }
  .cv-contact { margin: 6px 0 0; font-size: 9pt; color: #475569; }
  .section-heading {
    margin: 16px 0 6px;
    font-size: 10.5pt;
    letter-spacing: .06em;
    color: var(--accent);
  }
  .section-heading.ruled { border-bottom: 1px solid #e2e8f0; padding-bottom: 3px; }
  .body { margin: 0 0 6px; }
  .bullets { margin: 4px 0 8px; padding-left: 16px; }
  .bullets li { margin-bottom: 2px; }
  .entry { margin-bottom: 10px; }
  .entry-head { display: flex; justify-content: space-between; gap: 12px; align-items: baseline; }
  .entry-title { font-weight: 600; }
  .meta { font-size: 8.5pt; color: #64748b; white-space: nowrap; }
  .subtitle { display: block; font-size: 9.5pt; color: #475569; }
  .link { font-size: 9pt; color: var(--accent); }
  .skills { margin: 0; }
  .skill-row { display: flex; gap: 8px; margin-bottom: 4px; }
  .skill-row dt { font-weight: 600; min-width: 90px; }
  .skill-row dd { margin: 0; }
  .cv-columns { display: flex; gap: 22px; }
  .cv-sidebar { flex: 0 0 34%; }
  .cv-main { flex: 1 1 auto; min-width: 0; }
  .cv-sidebar .section-heading { margin-top: 0; }
  @media print {
    body { background: #ffffff; padding: 0; }
    .cv-page { box-shadow: none; max-width: none; min-height: auto; padding: 0; }
    .cv-columns { gap: 18px; }
  }
</style>
</head>
<body>
<div class="cv-page">
${header}
${body}
</div>
</body>
</html>`;
}

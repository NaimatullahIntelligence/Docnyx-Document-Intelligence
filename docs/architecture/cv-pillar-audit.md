# CV pillar audit (Stage 7I)

Covered by `scripts/cv-smoke.ts` with evidence:

- Parse/import: confidence, name/email/phone, roles,
  bullets, education, skills, summary from sample CV text.
- Analysis + ATS: score, findings, keyword match/missing,
  per-country ATS notes for every pack (SA iqama, US photo).
- Content library: 15 job families, bilingual EN+AR.
- Templates: every CV template renders HTML with the name
  and exports DOCX + PDF over 500 bytes.
- Country templates: required codes render, personal/photo/
  section-order checks, paper sizes (US Letter, A4).
- Photo: SA/DE embed in HTML/DOCX/PDF; US/GB/CA omit by
  default at every layer; explicit opt-in renders;
  silhouette placeholder when no photo uploaded.
- Application pack formats, outreach email, follow-up,
  interview prep questions.

Gaps closed in 7I (smoke):

- Arabic-heading CV (SA country template) renders
  `lang="ar" dir="rtl"` with Arabic headings. Note: Arabic
  headings exist on country templates flagged
  `arabicHeadings`; the generic templates fall back to
  English headings — documented, no Arabic invented.
- Empty CV: HTML has no `undefined`/`[object` leaks and
  DOCX/PDF exports are valid non-trivial files.
- Sparse CV (name only) renders without undefined leaks.

Print output uses the shared print stylesheet (5Z) plus
the CV print button; browser/visual verdict remains
Naimat's. No new template claimed beyond the catalog.

## Update (Stage 8M): generic templates Arabic headings

`ARABIC_HEADINGS` moved to `templates.ts` (same data,
re-exported from country-templates) and attached to every
generic template; country templates fall back to the base
template's Arabic headings. Arabic-headings toggle now
works on any layout (Word/HTML; PDF engine still forces
English headings, Latin-font limit documented in render).
No Arabic invented. CV smoke verifies all generic
templates + rtl render.

# Tool gap list — reference sites + Adobe Acrobat vs DOCNYX

Reference set (docs/competitor-analysis.md): iLovePDF, Smallpdf, Adobe
Acrobat online, Zety, Resume.io, Canva, ABBYY. Acrobat added explicitly
as the PDF feature reference. Competitor facts are general knowledge,
not live-verified; DOCNYX facts are from the code.

## Already in DOCNYX (tick)

PDF to Word/Excel/Text/Images, Images to PDF, Word to PDF, Merge, Split,
Compress, Rotate, Extract Pages, Remove Pages, Page Numbers, Watermark,
OCR image/PDF, Summarize, Extract Tables/Entities/Fields, Classify,
Compare, Translate, Batch, Spreadsheet analysis, Generate document,
CV builder (33 country + 9 generic templates), Documents OS pipeline,
chat assistant, automations, API keys/webhooks.

## Missing, critical order (implement chunk by chunk)

1. Crop PDF pages (Acrobat/iLovePDF staple) — feasible with pdf-lib crop box.
2. Organize / reorder pages — feasible, page order input.
3. PDF metadata view/edit (title/author/subject/keywords) — pdf-lib native.
4. Sign PDF (typed/drawn signature stamp) — draw text/image on page.
5. Redact PDF (cover regions) — honest limit: visual cover only unless
   content stream removed; must warn, never claim secure redaction falsely.
6. Protect PDF with password — pdf-lib cannot encrypt; needs a real
   encryption library decision (dependency) — do not fake it.
7. Unlock PDF — same dependency decision; only for PDFs the user owns.
8. Resize / scale pages (A4/Letter/custom) — pdf-lib page resize.
9. PDF to HTML / CSV — operations exist (pdfToHtml/pdfToCsv) but no tool
   pages in the catalog yet; add catalog entries.
10. Excel to PDF, PowerPoint to PDF, PDF to PowerPoint — no engine in
    repo (xlsx decision pending; office rendering not available).
    Documented, not claimed.
11. Edit PDF text in place — Acrobat-grade; not feasible honestly with
    current engine. Documented gap.
12. Fill & sign forms (AcroForm fill) — pdf-lib form API exists; feasible
    chunk: list fields + fill values.
13. Flatten PDF (form fields/annotations into page) — pdf-lib form flatten.
14. Grayscale PDF — needs image re-encode pipeline; later chunk.
15. Repair PDF — partial: tolerant load exists; a dedicated tool page
    that re-saves a damaged-but-loadable PDF is feasible.

Rules: every tool Arabic/English surfaces like existing tools (tool-name
Arabic keys await Ashu copy, documented), tools list entry, clean error
cases, http smoke lock, no invented claims, locks unchanged.

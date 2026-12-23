# Conversion fidelity — Stage 1A audit

Scope: PDF→DOCX, PDF→Excel, PDF→CSV and OCR spreadsheet exports, audited
against hard synthetic fixtures and then improved. Measured with
`bun run smoke:fidelity` (`scripts/fixtures/fidelity.ts`).

## Before the fix (measured)

- **Invoice table with a blank cell and a wrapped cell**: `detectTables` found
  **0** tables on the invoice page (it only found the Arabic table on page 2).
  Requiring an identical, fully non-empty cell count on every row discarded the
  block as soon as one cell was blank or a note wrapped to a second line.
- **Excel cell typing**: every table cell was written as text, so `12`,
  `4,800.50`, `12.5%`, `(4.2)%` and `$6,100.75` could not be summed or sorted.
- **CSV**: `pdfToCsv` wrote one row per extracted text line and ignored detected
  tables entirely, so it was not tabular.
- **DOCX→PDF**: used `mammoth.extractRawText`, so tables became loose lines,
  images, headings, bold/italic and lists were all lost.

## After the fix (measured)

- Both tables are detected: invoice **5×6** (blank `Notes` cell preserved,
  wrapped cell reads "Awaiting sign-off from finance") and the Arabic table
  **4×3**.
- Excel cells are typed: `12` (number), `4800.5`, `0.125` with a percent format,
  `(4.2)%` → `-0.042`, `$6,100.75` → `6100.75`, while the reference code `007`
  stays text. Column widths follow content.
- CSV is tabular (page, table, column 1…n) whenever tables are found, matching
  the XLSX export; otherwise it falls back to text lines.
- OCR spreadsheet exports use the same coercion and number formats.
- DOCX→PDF keeps headings, inline bold/italic, bullet lists, real ruled tables
  with a shaded header row and embedded images, and right-aligns Arabic text
  using an embedded Unicode font.

## What still cannot match Adobe / ABBYY, and why

1. **Merged cells and spanning headers.** PDF extraction clusters text into
   columns; it does not reconstruct rowspan/colspan. A merged header becomes a
   normal cell plus empty cells. Adobe/ABBYY recover full cell geometry from
   ruling intersections and content bounds.
2. **Nested and multi-page tables.** Detection is per page and per contiguous
   block: a table split across pages becomes two tables, nested tables are not
   modelled, and DOCX→PDF does not repeat header rows on new pages.
3. **Font fidelity.** PDF→DOCX substitutes a font when the source font is not
   embeddable or has a broken `ToUnicode` map. DOCX→PDF uses Helvetica for Latin
   and DejaVu for other scripts, not the document's fonts, and applies no
   kerning/ligature shaping. Adobe runs a full layout engine.
4. **Dates, formulas and ambiguous codes.** Dates and codes without leading
   zeros are deliberately kept as text; spreadsheet formulas are never
   reconstructed. ABBYY infers dates, locales and currency conventions.
5. **Scanned PDFs.** Complex scans still depend on the OCR path; there is no
   ML layout reconstruction of columns, frames or floating objects.
6. **Multi-column and magazine layouts.** PDF extraction is line-based, so
   drop caps, sidebars and text frames can reorder. DOCX multi-column sections
   are approximated as a single flow.
7. **Arabic shaping.** Extracted visual-order Arabic is normalised to logical
   order, but generated PDFs do not shape glyphs; extraction can still merge a
   lam-alef (`الإيرادات` → `اإليرادات`) in the Arabic table header.
8. **Floating images.** DOCX images are embedded inline at natural size capped
   to the text width; floating anchors, text wrapping and z-order are ignored.

Root cause is budget: these are pure JavaScript implementations (pdf-lib,
pdf.js, xlsx, mammoth, Tesseract) with no proprietary layout or OCR ML models,
so they favour preserving content and structure over pixel-perfect layout.

## Unverified

- The conversion UIs in a browser (checks here are library-level only).
- The OCR HTTP endpoint smoke after the export change (needs the dev server).
- Large real-world documents; the fixtures are synthetic and small.
- LibreOffice/Word visual comparison and page-count regression for DOCX→PDF.
- Arabic shaping quality in generated PDFs (embedded font, no shaping engine).

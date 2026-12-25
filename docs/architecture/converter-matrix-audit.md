# Converter matrix audit (Stage 7D)

Catalog: 25 tools in `src/lib/tools/catalog.ts`, each slug and
op unique (now smoke-locked in `scripts/contract-smoke.ts`,
which also checks every op has a server handler reference in
operations, automation ops, or its own API route). Routes not
in the catalog are not claimed.

| Tool | Op | Smoke coverage |
| --- | --- | --- |
| pdf-to-word | pdfToDocx | smoke, mixed, docx (page-fit) |
| pdf-to-excel | pdfToXlsx | scale, table |
| pdf-to-text | pdfToText | scale |
| pdf-to-images | pdfToImages | scale, ocr |
| images-to-pdf | imagesToPdf | smoke (7E output) |
| word-to-pdf | docxToPdf | fidelity |
| merge-pdf | mergePdf | smoke |
| split-pdf | splitPdf | smoke |
| compress-pdf | compressPdf | smoke |
| rotate-pdf | rotatePdf | smoke (7E output) |
| extract-pages | extractPages | smoke |
| page-numbers | addPageNumbers | smoke |
| watermark | addWatermark | smoke |
| ocr-image | ocrImage | ocr |
| ocr-pdf | ocrPdf | ocr |
| summarize | summarize | intelligence route |
| extract-tables | extractTables | table |
| extract-entities | extractEntities | intelligence route |
| classify-document | classify | os |
| extract-fields | extractFields | os |
| compare-documents | compare | intelligence route |
| translate | translate | translate |
| batch-convert | batch | batch route |
| analyze-spreadsheet | analyzeSpreadsheet | spreadsheets route |
| generate-document | generateDocument | generate |

Arabic/RTL preservation: PDF-to-Word keeps Arabic text and
footer (docx smoke structural checks; Microsoft Word remains
ground truth for visual verdict, LibreOffice render is
approximate). Upload guards from 5D: 25 MB/file, 60 MB total,
20 files, magic-byte MIME, sanitized names, page budgets;
API errors carry `{ ok: false, error }` shape (4U audit).

6B regression re-check (7D): `smoke:docx` PASS with real
render — "page-fit: 1 page with fit, 2 without — regression
exercised", headers/footer intact. No regression.

Stage 7F root-caused the 7E flake: pdf-lib's JPEG embedder
ignores `byteOffset`, and small rendered JPEGs are pooled
Buffer slices (observed 1228 bytes at byteOffset 7744), so
`compressPdf` embedding `page.buffer` directly failed with
"SOI not found in JPEG" depending on render size — the same
class as the 6B fixture bug. Reproduced deterministically
with an offset JPEG view, fixed by copying to a fresh
`Uint8Array` at every embed site (`pdf/ops.ts` compress +
images-to-pdf, `cv/export.ts`, `pdf/docx2pdf.ts`), regression
smoke added, 5/5 repeat smoke runs clean.

Stage 7E closed the named gaps: images-to-pdf output smoke
(2 PNGs -> 2 pages, image embedded; corrupt image raises
`PdfError` code `bad_image`) and rotate-pdf output smoke
(90 degrees applied to every page, original bytes unchanged,
corrupt PDF errors). One earlier smoke run failed inside a
JPEG embedder before the new checks and passed on rerun;
recorded here as an observed flake, not hidden.

Gaps documented, not claimed: corrupt/oversized inputs are
guarded at upload (5D) but not smoke-exercised per route;
live HTTP and browser/visual checks not run.

## Converter happy paths over HTTP (2026-12-26)

All 15 operations verified over real HTTP against a
local production server with the bundled samples
(bilingual letter PDF, Arabic invoice PNG): pdfToDocx,
pdfToXlsx, pdfToText, pdfToHtml, pdfToCsv, pdfToImages,
imagesToPdf, docxToPdf (fed the pdfToDocx output),
mergePdf, splitPdf, compressPdf, rotatePdf,
extractPages, addPageNumbers, addWatermark — every one
200 with the right mime, correct magic bytes (PK for
DOCX/XLSX, %PDF, PNG signature, doctype HTML) and
non-empty output. Spreadsheet analyze over HTTP: the
generated XLSX and a CSV both 200 with workbook/sheet
structure (CSV rowCount 2). Representative families
(pdfToDocx, pdfToText, imagesToPdf, mergePdf, CSV
analyze) are locked in `scripts/http-smoke.ts`; the
full 15 stay a manual probe so the smoke stays fast and
under the convert rate limit. No gap found; the xlsx
dependency was not touched.

# Pooled Buffer / byteOffset sweep (Stage 7G)

Rule learned in 6B/7F: pdf-lib's JPEG embedder ignores
`byteOffset`, so pooled Buffer slices fail. Sweep of every
site where Buffer/Uint8Array reaches a parser or embedder:

Fixed (fresh `Uint8Array.from(...)` copy before embed):

- `src/lib/pdf/ops.ts` compress + images-to-pdf (7F)
- `src/lib/cv/export.ts`, `src/lib/pdf/docx2pdf.ts` (7F)
- `src/lib/generate/studio.ts` chart PNG embed (7G, uniform)

Verified safe with offset-view inputs (regression smoke):

- `PDFDocument.load` respects offset (searchable/tounicode
  direct loads safe; ops/translate already `Buffer.from`).
- XLSX parse via `parseSheetFile` respects offset
  (`Buffer.from(data)` copies viewed bytes first).
- PNG embedder respects offset (tested 7F), normalized anyway.
- Mammoth sites pass `Buffer.from(data)`, which copies the
  viewed bytes; JSZip reads Buffers by slice semantics.
- Base64 decode sites (`server/files.ts`, batch route,
  workflow) produce fresh Buffers; `Buffer.from(data)` copies
  before `.toString("base64")`, so pooled slices encode the
  viewed bytes only.
- Upload bytes are size/MIME checked on the decoded Buffer
  itself (5D), no `.buffer` ArrayBuffer escape found in
  server code paths. `pdf/images.ts` `encoded.buffer` flows
  to PNG embed/base64, both offset-safe and now normalized
  at embed.

xlsx dependency itself unchanged; replacing it stays
Naimat's decision (5P brief).

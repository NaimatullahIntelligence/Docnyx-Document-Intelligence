# Unicode/Arabic text sweep (Stage 7N)

Swept for `\w` and ASCII-only character classes on user
text. Fixed:

- `src/lib/server/files.ts` sanitizeName (7M).
- `src/lib/cv/export.ts` safeFileName: Arabic CV names
  collapsed to "cv"; now Unicode letters kept.
- `src/lib/generate/studio.ts` document base name: Arabic
  titles collapsed to "document"; now kept.

Verified safe (Arabic range already included or input is
not user text): chat retrieval tokenize and compare
normalize include \u0600-\u06ff; OCR language-code cleanup
(codes are ASCII by definition); tounicode hex cleanup;
workbook digit extraction; docx2pdf HTML tag pattern
(tag names are ASCII).

Regression smoke: Arabic CV filename survives, English
slug unchanged, Arabic upload filename + traversal (7M),
Arabic chat retrieval (7K), Arabic sheet headers (7L).

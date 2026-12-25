# Document generate/studio audit (Stage 7Q)

`src/lib/generate/studio.ts` `generateDocument(spec)`:
formats docx/xlsx/pptx/pdf with correct MIME, themes
corporate/minimal/mono, sections, optional table, table of
contents, bar/line/pie charts rendered to PNG for formats
without native charts (embed normalized 7G). Filename from
title, Unicode-aware (7N): Arabic titles survive, empty
title falls back to "document", 60-char cap. No template
claimed beyond what exists: spec-driven generation, three
themes, four formats.

Smoke (os): Arabic title docx filename keeps Arabic and
output >500 bytes; empty title/sections PDF falls back to
document.pdf; bar chart PDF renders >1 KB.

# DOCNYX — Build Plan (Phases 0–2)

## Environment reality check

- Sandbox: Node 22 / Bun 1.4, Next.js 16 App Router, no Python libs, **no** system
  `tesseract`, `libreoffice`, `poppler`, `qpdf`, `pdftoppm`.
- npm registry reachable → all processing implemented in pure TypeScript so the
  project stays at $0 infrastructure cost and deploys as one Next.js app.

| Blueprint (Python) | DOCNYX implementation (TS) |
| --- | --- |
| FastAPI backend | Next.js Route Handlers (`src/app/api/*`) |
| PyMuPDF / pypdf | `pdfjs-dist` (read/render/text) + `pdf-lib` (write/manipulate) |
| Tesseract (system) | `tesseract.js` (WASM, eng + ara) |
| Camelot / Unstructured | custom layout/table heuristic over pdfjs text items |
| python-docx / openpyxl / python-pptx | `docx` / `xlsx` / `pptxgenjs` |
| LibreOffice conversion | layout-faithful re-typesetting (text-first, clearly labelled) |

> Conversion fidelity is reported per job (quality estimate), never promised.

## Architecture

```
Browser (React client)
  └─ POST base64 file(s) + options
        ▼
Next.js Route Handlers (src/app/api)
  ├─ /api/convert      conversion + PDF manipulation (pdf-lib, pdfjs, canvas)
  ├─ /api/ocr          tesseract.js (eng/ara), searchable PDF output
  ├─ /api/intelligence summarize / tables / entities / classify / fields / translate
  ├─ /api/chat         retrieval-grounded Q&A with page citations
  └─ /api/compare      document diff (text + clause/financial focus)
        ▼
AI provider layer (src/lib/ai)  ── provider-agnostic OpenAI-compatible client
        │  env: AI_PROVIDER, AI_API_KEY, AI_BASE_URL, AI_MODEL
        │  no key → deterministic extractive fallback (cited, never hallucinated)
        ▼
Library (src/lib/store.ts, zustand + localStorage) — no sign-up for free tools
```

Every processing task returns: status, timing, warnings, quality estimate, and
per-field source references (page numbers) where applicable.

## Delivery phases in this session

### Phase 0 — Foundation
- Repo structure, tool catalog (single source of truth for nav + SEO pages),
  processing libs, tests scaffold.

### Phase 1 — MVP utilities
- Homepage, drag-and-drop upload, tool workspace pages, download results.
- pdf→word, pdf→excel, pdf→text, pdf→images, images→pdf, word→pdf,
  merge, split, compress, rotate, page numbers, watermark, extract pages.

### Phase 2 — Intelligence
- Text extraction with page references, OCR (English + Arabic), summaries,
  document chat with cited answers, table extraction, entity extraction,
  classification, structured field extraction (JSON/CSV), compare, translate.

## Out of scope this session (documented, not faked)
Auth/Neon DB, billing (Razorpay), workflows, webhooks, API keys, enterprise
roles, digital signatures. Upgrades are planned in `docs/architecture/ROADMAP.md`.

## Definition of done for this session
- Real documents processed end-to-end, downloadable outputs.
- AI answers cite page numbers and say "not present in the document" when true.
- Graceful degradation with no AI key and no network for AI.
- `bun run typecheck` passes.

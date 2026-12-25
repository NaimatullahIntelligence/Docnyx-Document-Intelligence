# Decision brief — Protect/Unlock PDF + Excel/PowerPoint conversions

Status: **decision only, nothing implemented.** Registry facts checked
2026-12-26 (npm latest, license, unpacked size). Locks unchanged:
zero budget, free tiers only, xlsx decision still pending with Naimat.

## 1. Protect / Unlock PDF

Current state: `pdf-lib` 1.17.1 (MIT) cannot encrypt or decrypt.
Encrypted PDFs are detected and rejected with a clean message today.

| Option | License | Size (unpacked) | What it gives | Risk |
| --- | --- | --- | --- | --- |
| **A. `@cantoo/pdf-lib` 2.11.1** (maintained pdf-lib fork) | MIT | ~26 MB | Same API as pdf-lib plus `encrypt()` with user/owner passwords and permissions; drop-in replacement | Fork supply chain; must re-verify every PDF op + smokes after swap; unlock of existing encrypted files is limited |
| **B. `qpdf-wasm`** (QPDF compiled to WASM) | Apache-2.0 | ~2.3 MB | Reference-grade encrypt/decrypt (AES-256), permissions, repair; the same engine professionals use | WASM loading in Next server routes; file-system shim work; larger integration effort |
| **C. `@neslinesli93/qpdf-wasm` 0.3.1** | ISC | ~1.4 MB | Smaller QPDF WASM wrapper | Less maintained; verify provenance before trusting with user passwords |
| **D. Do nothing** | — | 0 | Honest gap stays documented | Competitors all offer Protect/Unlock |

Security notes: passwords must never be logged or stored; processing
in-memory only; Unlock only with the user's own password (no cracking,
no permission-stripping claims beyond what the password allows).

**Recommendation: Option B (qpdf-wasm) for correctness, Option A if
speed matters more.** QPDF is the reference implementation for PDF
encryption; a fork swap (A) touches every existing PDF operation.
Either way: one chunk, full smoke + http verification, passwords
never persisted.

## 2. Excel / PowerPoint conversions

Current state: PDF→Excel exists (xlsx writer), spreadsheet analysis
exists, PDF→Word exists. Missing: Excel→PDF, PowerPoint→PDF,
PDF→PowerPoint. There is no office rendering engine in the repo.
LibreOffice exists on some dev machines but is not a deployable
dependency for the free-tier server.

| Option | License | Size | What it gives | Risk |
| --- | --- | --- | --- | --- |
| **A. `exceljs` 4.4.0** | MIT | ~22 MB | Read/write XLSX properly; Excel→PDF via our own table layout (values/formats, not pixel-perfect sheets) | Same decision as the pending xlsx Option 2 — one library solves both |
| **B. SheetJS vendor tarball 0.20+** | Apache-2.0 (community) | small | Patched xlsx parser (pending xlsx Option 1); still no PDF rendering | Non-npm supply chain pin |
| **C. `pptxgenjs` 4.0.1** | MIT | ~2.6 MB | Generate PPTX from extracted text/tables (PDF→PowerPoint as structured slides, not pixel copy) | Output is a rebuild, must be labelled honestly |
| **D. LibreOffice headless service** | MPL-2.0 | ~500 MB+ install | Real Excel/PowerPoint→PDF rendering fidelity | Not free-tier friendly; heavy ops; excluded by zero-budget hosting |
| **E. Do nothing** | — | 0 | Gap documented | Competitors offer these conversions |

**Recommendation: decide xlsx first.** If Option 2 (exceljs) is chosen
there, Excel→PDF (table layout) comes almost free in the same chunk
series. PDF→PowerPoint via pptxgenjs is a separate, honest
"structured slides" tool. PowerPoint→PDF without LibreOffice would be
a text-extraction rebuild — label it as such or skip it. Do not claim
pixel-perfect office conversion without a real rendering engine.

## Decisions needed from Naimat

1. Protect/Unlock: qpdf-wasm (correctness) vs @cantoo/pdf-lib (speed)
   vs defer.
2. xlsx: vendor tarball vs exceljs (already pending) — unlocks
   Excel→PDF path.
3. PDF→PowerPoint structured-slides tool: yes/no.

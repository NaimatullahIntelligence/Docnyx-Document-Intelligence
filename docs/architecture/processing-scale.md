# Processing scale and limits (Stage 1C)

This document records what DOCNYX does to stay inside a small VM's memory and
CPU budget, the measured profile of the heavy paths, and the limits users see.
It is deliberately conservative: the target is a 2 OCPU / 12 GB ARM machine,
while the measurements below were taken in the Ideavo sandbox (x64, shared
CPU). Treat the numbers as shape, not a target-VM guarantee.

## Measured profile

Fixture: the 2-page invoice PDF and 1-page structured DOCX from
`scripts/fixtures/fidelity.ts`. Cache was cleared before each operation.
RSS is the change during that single call.

| Operation | Wall time | RSS delta | Output | Notes |
|---|---:|---:|---:|---|
| pdfToText | 165 ms | 19.0 MB | ~0.5 KB | 2 pages, text layer |
| pdfToCsv | 40 ms | -1.0 MB | 1 KB | 2 tables detected |
| pdfToXlsx | 62 ms | 7.1 MB | 21 KB | 2 tables, typed cells |
| pdfToDocx | 113 ms | 10.8 MB | 10 KB | 12 text lines, 2 tables |
| docxToPdf | 97 ms | 16.0 MB | 6 KB | 9 paragraphs, 1 image, 1 table |
| OCR, 2 pages at 300 dpi | 5.1 s total (~2.1–2.3 s/page) | ~410 MB | — | local Tesseract, preprocessing on, 2550×3301 px pages |

The OCR baseline is dominated by the Tesseract worker and one page bitmap at a
time. Before Stage 1C, `renderPdfPages` returned every page bitmap in one array,
so a long scan multiplied that bitmap cost by the page count. OCR now renders
lazily with `renderPdfPageStream` and keeps only the current page.

## Limits and defaults

All values are environment-overridable; the defaults are tuned for one Node
process on a small VM.

| Limit | Default | Env var | Behaviour |
|---|---:|---|---|
| Weighted processing capacity | 2 | `PROCESSING_CONCURRENCY` | At most 2 light jobs, or 1 heavy job (OCR, PDF→Word/Images, compression), run at once |
| Waiting queue | 8 jobs | `PROCESSING_QUEUE_MAX` | Extra jobs wait FIFO; beyond this the request gets 503 |
| Queue wait timeout | 30 s | `PROCESSING_QUEUE_TIMEOUT_MS` | Waiting jobs fail with 503 and a retry delay |
| OCR scanned pages per request | 50 | `OCR_MAX_PAGES` | Pages with a useful native text layer are not counted; the request is rejected with 422 and a "split the PDF" message |
| OCR images per request | 20 | `OCR_MAX_IMAGES` | Rejected with 422 and a "fewer files" message |
| PDF-to-image pages | 100 | `PDF_TO_IMAGES_MAX_PAGES` | Rejected with 422 and a "split the PDF" message |
| PDF-to-image scale | 0.5–4× | — | Values outside the range are clamped, so one page cannot allocate an unbounded canvas |
| Embedded page images in OCR DOCX | 24 MB | `OCR_MAX_EMBED_IMAGE_BYTES` | Later page images are omitted from the DOCX only; text and other exports stay complete, with a warning |
| Result cache total | 32 MB | `RESULT_CACHE_MAX_BYTES` | LRU eviction keeps the store under the cap |
| Result cache entry | 4 MB | `RESULT_CACHE_MAX_ENTRY_BYTES` | Larger single results are not cached |
| Result cache TTL | 10 min | `RESULT_CACHE_TTL_MS` | Expired entries are pruned on access |
| Result cache entries | 200 | `RESULT_CACHE_MAX_ENTRIES` | Hard entry-count cap |
| Upload size | 25 MB/file, 60 MB total | — | Existing `files.ts` guard |

`RESULT_CACHE=off` disables the cache entirely.

## What changed

### Bounded weighted queue — `src/lib/server/limits.ts`

- Single-process weighted semaphore. Heavy operations claim weight 2, light
  operations weight 1, so an OCR request and a text conversion cannot run
  together on a 2-slot budget.
- FIFO waiters with a hard queue length and wait timeout.
- `BusyError` becomes HTTP 503 with `retry-after` and an explanatory message.
- `LimitError` becomes HTTP 422 with a stable code (`page_limit`,
  `file_limit`).
- Snapshot counters are exposed at `GET /api/status`.

Wiring:

- `/api/convert` holds a slot for the whole operation.
- `/api/batch` acquires a slot per file, so a batch cannot monopolise the VM and
  a busy item fails alone. Busy items are reported in the batch warnings.
- `/api/ocr` holds a weight-2 slot for the whole recognition/export pipeline.

### Streaming page rendering — `src/lib/pdf/render.ts`

- New `renderPdfPageStream` async generator; `renderPdfPages` remains as a
  collecting wrapper for the few callers that need every page.
- OCR detection at 110 dpi and full-resolution recognition both consume the
  stream, so only one page bitmap is live at a time (except the deliberately
  bounded DOCX image budget).

### Safe result cache — `src/lib/server/result-cache.ts`

- SHA-256 key over operation, options and input bytes; option key order is
  normalised.
- Identical in-flight requests share one computation instead of duplicating
  work.
- Successful outputs only; failures are never stored.
- Byte- and entry-bounded LRU with TTL, so the cache itself cannot become the
  memory problem.
- `runOperation` reports `cached: true` on hits; batch items record it in meta.

### User-facing messaging

- Busy: “The server is busy with other documents. Try again in a few seconds,
  or process fewer files at once.”
- Queue timeout: “The server is still busy after waiting…”
- Page cap: “This document has N pages, but the OCR scan limit on this server is
  50. Split the file into smaller PDFs and run them separately.”
- Image cap: “This request has N files, but the OCR image limit on this server
  is 20. Upload fewer files at once.”
- Image-budget omission: a warning names the pages left out of the DOCX and
  states that text and other exports are complete.

## Verification

- `bun run smoke:scale` — queue concurrency, overflow, timeout, page/file
  budgets, cache hit/miss/in-flight sharing, size and entry bounds, operation
  key stability, four mixed conversions under the real limiter, and a repeat
  load with an RSS growth bound.
- `bun run typecheck`
- `bun run smoke:fidelity` (unchanged conversion checks)
- `bun run smoke` (main library smoke)

`smoke:ocr` is an HTTP smoke and needs the dev server; it was not run for this
change. The OCR changes here were exercised by the local profile above and by
typechecking, not by a live HTTP request.

## Honest limits

- **Not measured on the target hardware.** The sandbox is not a 2 OCPU / 12 GB
  ARM VM. Run the same profile there before launch and adjust
  `PROCESSING_CONCURRENCY` and `OCR_MAX_PAGES` if needed.
- **No long-document stress run.** A 50-page 400 dpi scan, or a 20-image OCR
  request, has not been run end to end. The page budget and streaming path are
  designed for it, but that is a design claim, not a measurement.
- **Single process only.** The queue and cache are in-process. Multiple
  instances behind a load balancer would each have their own limits; that needs
  a shared store (Redis/Postgres) and is out of scope for this stage.
- **No disk-backed job queue.** Long jobs are still synchronous requests bounded
  by the route `maxDuration`; there is no resume-after-restart.
- **Cache is warm-only.** It is lost on restart and does not persist results.
- **OCR memory is dominated by Tesseract.** Streaming removes the per-page
  bitmap pile-up, but the worker itself still has a substantial baseline.
- **No visual or real-device verification.** The agent cannot view images or run
  the ARM target; UI messaging was checked by reading the response paths and by
  the smoke assertions, not by clicking through a browser.

# Batch processing audit (Stage 7M)

Route `POST /api/batch`: rate-limited, per-file processing
slot, **partial failure** — each item reports
completed/failed with outputs, warnings, meta, error and
timingMs; one bad file does not sink the batch. Outputs
zipped per file. Caps at decode: 20 files, 25 MB/file
(pre-decode base64 length guard), 60 MB total, empty
rejected, magic-byte MIME detection.

Gap found and fixed in 7M: `sanitizeName` used `\w`, which
stripped Arabic filenames to underscores. Now Unicode
letters/numbers are kept (`\p{L}\p{N}`), path traversal
still stripped via basename.

Smoke (os): Arabic filename survives, traversal stripped,
mixed PDF/text/PNG batch decodes with correct MIME,
21 files exceeds cap and throws.

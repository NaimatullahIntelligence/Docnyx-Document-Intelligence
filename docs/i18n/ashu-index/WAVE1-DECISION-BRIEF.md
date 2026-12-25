# Wave 1 decision brief (draft) — DOCNYX — Documents Intelligence (Documents OS)

For Jan, via Lead. Wave 1 of `PLACEHOLDER-RELEASE-SEQUENCING.md`: Group E auth/account (3 placeholder keys) and Group F upload limits/formats (7 placeholder keys). Each decision is one clear question, with the keys it releases and the common options. No option is chosen or recommended as a decision here; this brief only frames the choices. Nothing published. Film paused. Exact name lock without full stop; approved copy locks preserved; no new claim.

## Question 1 — Password minimum length (Group E)

- Ask: what is the shortest password a new account may set?
- Releases: `validation.password_min_length` (`{min_length}` fills in EN and AR).
- Common options: 8 characters (widely used baseline), 10 or 12 (stricter), or 8 plus a mix rule (letters/numbers/symbols) — note a mix rule would need one extra validation string, which does not exist yet.
- Copy impact: one number in one string; no other wording changes.

## Question 2 — Verification and reset link expiry (Group E)

- Ask: how long does an email verification link stay valid, and is the password-reset link the same or shorter?
- Releases: `auth.verify_sent_body`, `auth.verify_expired_body` (`{expiry_time}` fills; `{email}` is runtime). The reset-link expiry wording sits in the email pack (Group H, Wave 2) and should use the same decided value for consistency.
- Common options: verification 24 hours or 7 days; reset 30 minutes, 1 hour, or 24 hours. Same-for-both is simpler to explain; shorter reset is the stricter common practice.
- Copy impact: one duration phrase per language; Arabic duration wording follows the format guide once the value is known.

## Question 3 — Maximum upload file size (Group F)

- Ask: what is the largest single file a user may upload?
- Releases: `message.error_file_too_large`, `workspace.dropzone_formats`, `converter.dropzone_formats`, `converter.error_too_large_body` (`{max_size}` fills in all four, EN and AR).
- Common options: 10 MB, 25 MB, 50 MB, or 100 MB. The choice is a product/infrastructure decision (storage, conversion time, cost); copy only needs the number and unit.
- Copy impact: one value, formatted per format guide (Latin MB in both languages, bidi-isolated in Arabic).

## Question 4 — Supported formats beyond PDF-to-DOCX (Group F)

- Ask: which file formats may users upload, beyond the confirmed PDF-to-DOCX flow?
- Releases: `faq.file_formats_question`, `faq.file_formats_answer`, `workspace.dropzone_formats`, `converter.dropzone_formats`, `converter.error_unsupported_body` (`{supported_formats}` fills; the FAQ answer is then written to match, not before).
- Common options: PDF only for now (smallest honest list), PDF + DOCX, or PDF + DOCX + common image formats. Only formats the product actually accepts may be listed — the list is a claim the moment it ships.
- Copy impact: one format list in three strings plus the FAQ answer written after the decision, EN and AR.

## What answering all four releases

- 10 placeholder keys move to final (Group E 3 + Group F 7); sign-up, verification and upload flows then carry no placeholder.
- Counts after release: merge set grows only when Lead/Chaandni merge the released keys; placeholder total falls 267 → 257. Pricing hold (18), draft (1340) and merge set v8 (879) are untouched by Wave 1 itself.
- Release check: decided values identical in EN and AR, `{max_size}`/`{expiry_time}` bidi-isolated in Arabic, FAQ answer matches the real format list, QA-CHECKLIST sections A, B, H re-run.

## Not in this brief

Pricing, privacy/retention, OCR live status, support/email setup and product options stay in their later waves; no Wave 1 answer implies anything about them.

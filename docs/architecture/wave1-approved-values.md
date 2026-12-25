# Wave 1 approved values (2026-12-25)

Owner-approved ("Wave 1 tajweez approved, aage badho"), wired in
`src/lib/product-facts.ts` as the single source:

- Password minimum: **10 characters** — server `minPasswordLength`
  and auth UI config.
- Email verification link expiry: **24 hours** —
  `emailVerification.expiresIn`.
- Password reset link expiry: **1 hour** —
  `resetPasswordTokenExpiresIn` (explicit, was library default).
- Max upload: **25 MB per file / 60 MB total** — confirmed in code
  (`MAX_FILE_BYTES`/`MAX_TOTAL_BYTES`), now derived from constants.
- Supported upload formats: **PDF/JPG/PNG/TXT/DOCX/XLSX** — hero
  upload accept list from the same constant.

Placeholder copy strings (`{min_length}`, `{expiry_time}`,
`{max_size}`, `{supported_formats}`) stay held until placeholder
release wires runtime values with bidi isolation; the values they
will render are now approved and locked by contract smoke.
Pricing/privacy/support facts were not invented.

## Re-audit (Stage 10L, 2026-12-25)

Re-checked: password minimum 10 (server + auth UI config from
`PASSWORD_MIN_LENGTH`), verification expiry 24h
(`EMAIL_VERIFICATION_EXPIRY_SECONDS`), reset expiry 1h
(`PASSWORD_RESET_EXPIRY_SECONDS`). Contract smoke wave1 line
locks all values. Authenticated sign-up/verification/reset
round-trips and real email delivery remain not-run; no new
claim.

## Upload re-audit (Stage 10P, 2026-12-25)

Re-checked: 25 MB per file / 60 MB total derived from
`MAX_UPLOAD_FILE_MB`/`MAX_UPLOAD_TOTAL_MB`; hero accept list
PDF/JPG/PNG/TXT/DOCX/XLSX from `SUPPORTED_UPLOAD_ACCEPT`.
Document OS accept remains broader (adds CSV/MD/JSON) —
documented, not narrowed without a decision. Contract smoke
wave1 line locks values. Live upload round-trip not-run; no
new claim.

## Single-source re-audit (Stage 10T, 2026-12-25)

Grepped for duplicate hardcoded Wave 1 values. Password/expiry
already single-source (auth server + UI config from constants;
auth components read `emailAndPassword.minPasswordLength`).
Found and wired to `MAX_UPLOAD_FILE_MB`: upload-dropzone size
check + error message, hero/CV-importer/Document-OS hint text
(wording unchanged, value interpolated). Contract smoke now
locks these four files against a reintroduced hardcoded limit.
Left as documented copy, not wired: pricing-page feature strings
mention 25 MB — planned-tier copy awaiting owner pricing
confirmation (Stage 8A), value matches the approved fact.
Session expiry (7 days, `src/lib/auth.ts`) is not a Wave 1
value and was not touched. Placeholder copy remains held.

## 60 MB total + formats sweep (Stage 10U, 2026-12-25)

Total limit already derived: `MAX_TOTAL_BYTES` from
`MAX_UPLOAD_TOTAL_MB`, exposed on `/api/status`; the total-limit
error message now interpolates `MAX_UPLOAD_TOTAL_MB` directly
instead of re-deriving MB from bytes. Contract smoke locks
`files.ts` against a hardcoded 60 MB. No duplicate full formats
list exists: hero accept is `SUPPORTED_UPLOAD_ACCEPT`; other
accept lists are deliberately tool-specific (chat PDF/TXT/DOCX,
CV importer PDF/DOCX/TXT, automations PDF only, photo editor
JPG/PNG/WebP, Document OS broader incl. CSV/MD/JSON) and were
left documented, not narrowed. Tool catalog copy mentioning
JPG/PNG is per-tool description, not the supported-formats fact.
Placeholder copy remains held; no new claim.

## Wave 1 exact 10 keys merged (2026-12-25)

Ashu final EN/AR wording for the 10 Wave 1 keys merged, no silent
overwrite:

- **1 already exact:** `faq.formatsQ`.
- **7 placeholder values finalized** to approved wording (values
  now literal: 10 characters, 24 hours, formats list, 25 MB/file,
  60 MB total): `validation.passwordLength`, `auth.verifySentBody`
  (`{email}` stays a runtime value, bidi-isolate on render),
  `auth.verifyExpiredBody`, `converter.errorUnsupportedBody`
  (EN also "a PDF file" → "a supported file"),
  `workspace.dropzoneFormats`, `converter.errorTooLargeBody`,
  `faq.formatsA`.
- **2 new keys** EN+AR exact: `message.errorFileTooLarge`,
  `converter.dropzoneFormats`. Dictionary 1169 → 1171.
- Wired: tool pages FAQ now includes the released
  `faq.formatsQ`/`faq.formatsA` pair (held in Stage 9E);
  `faq.limitA` stays held (plan/limit facts undecided). Contract
  smoke updated to lock formats wired + limit held.
- Counts: placeholder 241 → 231, merge 905 → 915.

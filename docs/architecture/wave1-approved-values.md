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

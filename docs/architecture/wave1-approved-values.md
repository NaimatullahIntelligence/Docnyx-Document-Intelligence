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

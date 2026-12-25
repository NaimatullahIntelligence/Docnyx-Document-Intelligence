/**
 * Approved product facts (Wave 1, approved by the owner 2026-12-25).
 * Single source for values that copy placeholders refer to. Pricing,
 * privacy and support facts are deliberately absent until decided.
 */
export const PASSWORD_MIN_LENGTH = 10;
export const EMAIL_VERIFICATION_EXPIRY_SECONDS = 60 * 60 * 24; // 24 hours
export const PASSWORD_RESET_EXPIRY_SECONDS = 60 * 60; // 1 hour
export const MAX_UPLOAD_FILE_MB = 25;
export const MAX_UPLOAD_TOTAL_MB = 60;
export const SUPPORTED_UPLOAD_FORMATS = ["PDF", "JPG", "PNG", "TXT", "DOCX", "XLSX"] as const;
export const SUPPORTED_UPLOAD_ACCEPT =
  "application/pdf,image/jpeg,image/png,text/plain,.docx,.xlsx";

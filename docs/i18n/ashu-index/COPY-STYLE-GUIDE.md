# Copy style guide — DOCNYX — Documents Intelligence (Documents OS)

One page of the rules already decided across the audits, for Chaandni and
every future copy pack. No new copy and no new claim is introduced here;
where a rule came from an audit or a Lead decision, that source is named.

## Name and approved locks

- Exact name: **DOCNYX — Documents Intelligence (Documents OS)**, no full
  stop as part of the name; avoid a sentence full stop immediately after
  the full name. Arabic: ذكاء المستندات (نظام تشغيل المستندات).
- First or hero mention full, later DOCNYX, short form only in small
  spaces (lock 6C).
- Definition: understands documents in one workspace, classifies them,
  extracts fields, and suggests the next action, in Arabic and English.
- No pricing section or claim yet. No privacy claim without storage,
  retention, and sharing confirmation. Link later; no invented URL.
  Access after approval, no timeline promise. Billing in test mode: every
  billing surface says no real charge, until leaving test mode is
  separately decided.
- Never promise what is not confirmed: OCR, speed, accuracy, priority
  support, faster processing, job or ATS outcomes, retention, sharing
  behaviour, or any undecided feature, price, or policy. Undecided things
  are placeholders or draft, clearly marked, never filled by guessing.

## Terminology (terminology audit, v3, v8)

- One concept, one term, both languages. Document مستند is not File ملف.
  Upload رفع and Download تنزيل; تحميل only for loading/reloading.
  Workspace مساحة العمل, CV السيرة الذاتية, Dashboard لوحة التحكم,
  Sign in تسجيل الدخول, Create account إنشاء حساب.
- Settled variants: Contact support تواصل مع الدعم, Back to guides
  العودة إلى الأدلة, Convert a PDF تحويل ملف PDF, Uploading your file…
  جارٍ رفع ملفك…, Your usage استخدامك, Topic التصنيف vs Subject الموضوع,
  verify-email link تأكيد بريدك الإلكتروني vs heading تحقق من بريدك
  الإلكتروني, limit حد المستندات (revisit if non-document limits appear).
- Role differences are not inconsistencies: بحث for the Search button,
  البحث for the label; imperative ارفع / نزّل in step headings, noun
  forms elsewhere. Do not "fix" these into one form.

## Tone (Arabic and English tone audits, v6, v7)

- Arabic: formal but friendly, natural Arabic, never word-for-word
  translation, no dialect, no stiff officialese. Direct imperative, not
  يرجى. Errors never blame the user: تعذّر style, and server errors own
  the fault (حدث خطأ من جانبنا).
- English: short, plain, friendly; contractions; no jargon (utilize,
  leverage, functionality, in order to, kindly, please note). Errors say
  what happened and what to do next, without blaming the user.
- Security copy reveals nothing: forgot-password and invalid-credentials
  wording never says whether an account exists or which part was wrong.
  Real codes, links, keys, and secrets never appear in copy; placeholders
  only.

## Punctuation and capitalisation (punctuation audit, v5)

- Ellipsis is the single character …, never three dots.
- Arabic uses ؟ and ،; no ASCII ? or , inside Arabic strings.
- Buttons and links never end with a full stop, either language.
  Headings are sentence case, no final full stop; proper names keep
  capitals. Browser-tab and search titles use title case on purpose.
- Straight apostrophes. Exclamation marks are rare and deliberate.

## Aria and accessibility (aria audit, v4, Stage 5R readiness)

- Label in name: an aria-label starts with the visible text of its
  control. Icon-only controls and landmarks get clear, distinct labels.
- Group labels name groups, not controls. Live-region announcements are
  status text, not aria-labels. `guide_article.toc_aria` stays as the
  Lead decided; do not change it.
- Per-document actions carry `{document_name}` so screen-reader users
  know which document. Selected announcements use neutral wording
  (تم تحديد {command} in draft).
- Aria/context keys stay separate even when strings match (canonical
  Groups B–E); only Group A visible-label aliases may be canonicalised,
  at integration, by Chaandni.

## Length and layout (length audit, Lead decision)

- Current wording stays; wrapping is allowed. Buttons grow or wrap,
  headings wrap and never truncate with ellipsis. Browser-tab title
  truncation is expected and safe.
- Keep new buttons short (the set's longest is 27 characters) and check
  Arabic length against English; across the UI set the ratio is about 1.

## Placeholders, bidi, and format (bidi audit, format guide)

- Placeholder sets are identical in English and Arabic, and position
  follows each language's sentence structure, not English word order.
- At runtime, wrap every inserted value in bidi isolation (`<bdi>` in
  HTML, FSI…PDI in plain text): filenames, document names, emails, invoice
  and receipt numbers, prices, amounts, dates, DOCNYX, OCR, PDF, DOCX,
  API, and any user-supplied name inside Arabic.
- Western digits in both languages. Dates: 25 Dec 2026 / 25 ديسمبر 2026;
  never ambiguous all-numeric dates for users. Standard Arabic month
  names. Latin KB/MB/GB in both languages. Money and percent through
  formatters, never hand-built strings.
- Arabic counts are plural-safe: general shape plus 1, 2, 3–10, and 11+
  forms as separate keys where counts appear.

## Status discipline

- Final means mergeable now. Placeholder means waiting on a named
  decision or a runtime value. Draft means a skeleton for an unconfirmed
  feature or surface. Never promote a key's status without the decision
  or confirmation behind it, and never silently overwrite a conflicting
  string: flag it with the key and expected vs actual.
- Generate JSON from the source dictionary, never by parsing the Markdown
  index table (values containing | split columns; that error is recorded
  in CHANGELOG-V2 and must not recur).

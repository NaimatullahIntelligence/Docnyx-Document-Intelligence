# Runtime placeholder wiring spec — DOCNYX — Documents Intelligence (Documents OS)

For Chaandni. How to wire the 156 Group I runtime placeholder keys (and
the same placeholder types wherever they appear in other waves when those
release). No new copy, no new claim, and no value is decided here: every
example value below is an example only, marked as such, chosen to show
rendering and nothing else.

## Rules that apply to every placeholder

1. **Bidi isolation.** Wrap every inserted value in `<bdi>` in HTML, or
   Unicode FSI…PDI in plain text, in Arabic strings. In English strings
   isolation is harmless and recommended for user-supplied values, so a
   value can never reorder the sentence around it.
2. **Formatters, not hand-built strings.** Numbers, money, percent, dates,
   and durations go through locale formatters with Western digits in both
   languages, per the format guide. Never concatenate a currency symbol,
   percent sign, or unit by hand in code.
3. **Placeholder parity.** English and Arabic strings carry identical
   placeholder sets (verified 267/267 in the bidi audit). Wire the same
   variable to both; never add a value to one language only.
4. **Missing value behaviour.** If a runtime value is unavailable, hide the
   element or use its empty-state key. Never render the raw `{placeholder}`,
   an empty gap mid-sentence, or a guessed value.
5. **User-supplied values are text.** Names, filenames, queries, and titles
   are escaped as text, never interpreted as markup, in both languages.

## By placeholder type

### Names and titles — `{name}`, `{document_name}`, `{cv_name}`, `{title}`, `{page_title}`, `{dialog_title}`, `{billed_to}`, `{description}`, `{field}`, `{suggestion}`, `{step}`, `{source}`

- Formatter: none; the value as stored, trimmed. Isolate always: a Latin
  name inside Arabic, or an Arabic name inside English, must not reorder
  surrounding words or punctuation.
- Example only: `{name}` = "Sara" in `dashboard.welcome_heading`
  - EN: Welcome back, Sara
  - AR: مرحبًا بعودتك، Sara (name isolated; Arabic comma stays with the sentence)

### Filenames and extensions — `{filename}`, `{extension}`, `{type}`

- Formatter: filename as stored, extension upper-case Latin (PDF, DOCX)
  in both languages. Isolate the whole filename including its extension,
  so a trailing Arabic full stop or ؟ never attaches to the extension.
- Example only: `{document_name}` = "report.pdf" in
  `workspace.delete_dialog_body`
  - EN: Delete report.pdf? This can't be undone.
  - AR: حذف report.pdf؟ لا يمكن التراجع عن هذا الإجراء. (filename isolated before ؟)

### Counts — `{count}`, `{done}`, `{total}`, `{failed}`, `{remaining}`, `{position}`

- Formatter: integer through the number formatter, Western digits.
- Arabic plurals: pick the key by CLDR category, never by building the
  noun in code. Document counts: `count.documents_one` (1, no number
  shown), `_two` (2, no number shown), `_few` (3–10), `_many` (11–99),
  `_other` (100+, and 0 where the surface shows it). The same pattern
  applies to pages (`filetype.pages_few/_many`), relative time
  (`relative_time.*_few/_many`), and every other count key set.
- Example only: `{count}` = 5
  - EN: 5 documents (`count.documents_few`)
  - AR: 5 مستندات (same key, Arabic few form)
- Example only: `{count}` = 1 → EN "1 document", AR "مستند واحد" (`_one`
  key; do not render "{count} مستند" with 1 substituted).
- Where one key serves all counts (for example `search.results_count`),
  the Arabic string is already count-safe ("عدد النتائج: {count}"); wire
  the number only, do not add a noun.

### Dates and times — `{date}`, `{updated_date}`, `{time}`, `{year}`

- Formatter: format-guide forms, 25 Dec 2026 / 25 ديسمبر 2026, standard
  Arabic month names, Western digits, never ambiguous all-numeric dates
  for users. `{year}` is a plain 4-digit year. Isolate the formatted
  date inside Arabic.
- Example only: `{date}` = 25 Dec 2026 in `workspace.meta_created`
  - EN: Created 25 Dec 2026
  - AR: أُنشئ بتاريخ 25 ديسمبر 2026

### Durations — `{minutes}`, `{reading_time}`, `{time_remaining}`, `{retry_time}`

- Formatter: whole minutes as an integer; the unit word is already in the
  string. `{time_remaining}` and `{retry_time}` arrive pre-formatted as a
  short duration in the current language (for example "5 minutes" /
  "5 دقائق", example only) and are isolated as one value.
- Example only: `{minutes}` = 6 in `guides.card_reading_time`
  - EN: 6 min read
  - AR: مدة القراءة: 6 دقيقة

### Money — `{amount}` (and `{price}` when Wave 5 releases)

- Formatter: currency formatter only, with the decided currency when
  pricing exists; until then these keys stay held and nothing renders a
  price. Isolate the formatted amount inside Arabic so symbol and digits
  stay together and in order.
- Example only, not a price: `{amount}` rendered by the formatter in
  `invoice_detail.amount_value` appears identically in EN and AR strings;
  only surrounding labels differ.

### Percent and progress — `{percent}`, `{state}`

- Formatter: integer percent; the % sign is already in the string in both
  languages, so pass the number only. `{state}` is a localized state word
  from the dictionary (uploading, converting, done, failed), never a raw
  status code.
- Example only: `{percent}` = 60 in `converter.aria_progress`
  - EN: Conversion progress: 60%
  - AR: تقدم التحويل: 60%

### Sizes — `{size}`

- Formatter: value plus Latin unit KB/MB/GB in both languages, one
  decimal at most, Western digits; isolate value and unit together.
- Example only: `{size}` = "2.4 MB" in `workspace.meta_size` renders the
  same in EN and AR, inside each language's label.

### Pages and ranges — `{page}`, `{total_pages}`, `{from}`, `{to}`, `{page_range}`

- Formatter: integers, Western digits. Ranges keep the en dash already in
  the string; isolate each number so the range never flips in Arabic.
- Example only: `{from}` = 1, `{to}` = 20, `{count}` = 57 in
  `pagination.showing_range`
  - EN: Showing 1–20 of 57
  - AR: عرض 1–20 من 57

### Search query — `{query}`

- Formatter: the user's exact text, trimmed, escaped, isolated. Never
  corrected, translated, or truncated silently; if truncated for layout,
  the full query stays in the aria label.
- Example only: `{query}` = "invoice" in `search.results_heading` renders
  inside each language's heading with the query isolated.

### Identifiers — `{invoice_number}`

- Formatter: as issued, Latin digits/letters, isolated. Never reformatted,
  never translated, identical in EN and AR.
- Example only: an invoice number renders unchanged in
  `invoice_detail.number_value` and its aria labels in both languages.

## Checks before calling wiring done

- Render every Group I key in both languages with example values,
  including a Latin filename inside Arabic, an Arabic name inside English,
  counts of 0, 1, 2, 5, 11, and 100, and a missing value.
- Confirm no raw `{placeholder}` can reach the screen, no sentence
  reorders around a value, and aria labels read the same values as the
  visible text (QA sections A, B, H, J).
- Counts today are unchanged by this spec: merge v8 879, pricing hold 18,
  placeholder 267 (156 of them runtime), draft 1340.

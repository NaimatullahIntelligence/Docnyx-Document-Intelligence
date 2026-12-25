# Bidi and placeholder-format audit (draft) — DOCNYX — Documents Intelligence (Documents OS)

Audit of the 267 placeholder strings (EN/AR) that are held out of the merge set. Draft report only; no change applied. Nothing published. Film paused. Exact name lock without full stop; approved copy locks preserved; no new claim.

## Consistent

- Placeholder sets match exactly between English and Arabic on all 267 keys; no placeholder is missing, added or renamed in translation.
- Placeholder position follows Arabic sentence structure, not English word order. Example `email.receipt_body`: EN "Your {plan} plan payment of {price} on {date} is recorded under invoice {invoice_number}" / AR "تم تسجيل دفعة خطة {plan} بمبلغ {price} بتاريخ {date} تحت الفاتورة {invoice_number}".
- 44 strings carry more than one placeholder; in each, the Arabic order reads naturally with the values in place.
- Count strings keep the Arabic plural forms (1, 2, 3–10, 11+) as separate keys, so `{count}` never forces one grammar form.

## Where bidi isolation is needed at runtime

The strings themselves are correct; the risk appears when a Latin-script or numeric value is inserted into an Arabic sentence. Recommendation for Chaandni: wrap every inserted runtime value in bidi isolation (`<bdi>` in HTML, or Unicode FSI U+2068 … PDI U+2069 in plain text) instead of editing the strings. Priority groups:

| Value type | Placeholders (occurrences) | Risk without isolation |
| --- | --- | --- |
| User-generated names | `{document_name}` 23, `{name}` 16, `{filename}` 15, `{title}`/`{page_title}` 7, `{query}` 5, `{cv_name}` 2 | A Latin filename or title inside Arabic can pull following punctuation (، . :) to the wrong side. |
| Contact values | `{support_email}` 6, `{email}` 2 | Email addresses are LTR with dots; trailing Arabic punctuation can jump before the address. |
| Money and numbers | `{price}` 8, `{amount}` 2, `{count}` 30, `{used}`/`{limit}`/`{total}` 22, `{percent}` 3 | Currency symbol and digits order; percent sign side. Use the format guide's number/currency formatter, then isolate. |
| Dates and times | `{date}` 16, `{time}` 6, `{expiry_time}` 4 | Formatted dates contain digits and month names; isolation keeps the whole date as one unit. |
| Identifiers | `{invoice_number}` 7, `{last4}` 1, `{shortcut}` 2 | Mixed letter/digit codes can reorder visually. |

## Specific risky keys (examples, same fix: isolate the value)

| Key | Arabic string | Why it is risky |
| --- | --- | --- |
| `billing.price_per_month`, `pricing.plan_price_monthly` | {price} شهريًا | String starts with the value (60 of 267 Arabic strings do). The first strong character sets paragraph direction, so an un-isolated price can flip the line. |
| `upload_queue.file_progress` | {filename}: {percent}% | Two LTR values with colon and percent sign; without isolation the colon/percent can attach to the wrong value. |
| `filetype.aria_pdf` (and docx/cv/guide/unknown) | {filename}، مستند PDF | Arabic comma directly after a Latin filename is the classic punctuation-jump case. |
| `checkout.summary_price` | السعر: {price} {billing_period} | Two adjacent placeholders; isolation keeps price and period in order. |
| `auth.verify_sent_body` | أرسلنا رابط تحقق إلى {email}. تنتهي صلاحيته خلال {expiry_time}. | Email followed by a full stop; the stop can render before the address without isolation. |
| `converter.success_body` | تم تحويل {filename}. نزّله أدناه. | Same full-stop-after-filename case. |

## Format notes

- `{percent}` strings write the percent sign after the value in both languages (`{percent}%`); the formatter should decide sign placement per locale rather than the string. Flagged for Chaandni, no string change proposed yet.
- `{price}`/`{amount}` carry no currency symbol in the string; symbol and position come from the formatter, per the format guide. Correct as is.
- Note placeholders (`{retention_note}`, `{policy_note}`, `{response_time_note}`, `{upgrade_note}`, `{theme_note}` etc.) insert whole sentences; isolate as a block so their internal punctuation cannot leak into the host sentence.

## Summary

- 267 placeholder strings checked: placeholder sets identical EN/AR, Arabic positions natural, plural forms preserved.
- No string edits proposed. The fix is one runtime rule: isolate every inserted value (`<bdi>` / FSI…PDI), with money, percent and dates coming from the formatter.
- 60 Arabic strings begin with a placeholder and 172 end with one; those are the highest-value places to verify isolation during integration.
- No change applied; this report is draft.

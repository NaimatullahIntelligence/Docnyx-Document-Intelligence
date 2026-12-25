# English tone and plain-language audit (draft) — DOCNYX — Documents Intelligence (Documents OS)

Audit of the English strings in the v6 merge set (879 keys). Draft report only; no change applied. Nothing published. Film paused. Exact name lock without full stop; approved copy locks preserved; no new claim.

Target tone: plain, friendly, clear; no jargon, no long sentences, no blaming the user.

## Consistent

- Short sentences throughout: average string is under 4 words (most are labels); only 4 strings run over 20 words, and the longest single sentence in the set is the approved product definition (24 words), which is a locked line and stays as approved.
- No jargon: no "utilize", "leverage", "functionality", "in order to", "kindly" or "please note" anywhere. Technical words that remain (PDF, DOCX, OCR, workspace, invoice) are the product's own confirmed terms from the glossary.
- No blaming tone: no "you must", no "invalid" aimed at the user (one field-level exception below), errors say what happened and what to do next ("The upload didn't finish. Please try again.", "Something went wrong on our side.").
- Contractions are used consistently for friendliness (couldn't, didn't, isn't, don't); no stiff "do not / cannot / will not" forms anywhere.
- "Please" appears in 34 strings, all in the same polite-request pattern, matching the Arabic direct-imperative warmth after the v6 unification.
- No "Oops", no over-apologising; one exclamation mark in the whole set (`checklist.all_done_line`), same as Arabic.

## Mismatch to decide (draft proposal)

| Key | Current English | Proposal | Reason |
| --- | --- | --- | --- |
| `validation.invalid_characters` | This field contains invalid characters. | This field contains characters that aren't allowed. | "Invalid" is system jargon and reads as blaming; the proposal says the same thing in plain words. Arabic to match: يحتوي هذا الحقل على أحرف غير صالحة. → يحتوي هذا الحقل على أحرف غير مسموح بها. |

## Summary

- 879 English strings checked: plain, friendly, short sentences, no jargon, no blaming tone.
- 1 key with a jargon word, listed above with a proposal (EN and matching AR).
- No change applied; this report is draft.

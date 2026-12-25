# Arabic tone and formality audit (draft) — DOCNYX — Documents Intelligence (Documents OS)

Audit of the Arabic strings in the v5 merge set (879 keys). Draft report only; no change applied. Nothing published. Film paused. Exact name lock without full stop; approved copy locks preserved; no new claim.

Target tone: formal but friendly Modern Standard Arabic, natural rather than word-for-word, non-blaming errors.

## Consistent

- No dialect words found. Checked common Egyptian/Levantine markers (عشان، كده، دلوقتي، أوي، مش، عايز، بدي، شو، هيك، ليش، وين، هلق، لسه، كمان): none appear. The one يعني (`faq.test_mode_charge_answer`, "وضع الاختبار يعني…") is the standard verb "means", not dialect filler.
- Error tone is non-blaming throughout: تعذّر style in 19 strings, "حدث خطأ من جانبنا" for server errors, no string blames the user.
- Greetings and thanks are warm standard Arabic: مرحبًا بك، مرحبًا بعودتك، شكرًا لك، شكرًا لملاحظاتك.
- No stiff officialese: no نود إعلامكم، بناءً على، وفقًا لـ، المذكور أعلاه or similar bureaucratic phrasing anywhere.
- Second-person address is consistent (possessive ـك, direct imperatives) with no switch to plural/formal أنتم forms.

## One formality mismatch: يرجى vs direct imperative

11 older strings (message/toast/validation/system packs) use يرجى + verbal noun, the formal-notice style. The rest of the set (22 strings) uses the friendlier direct imperative حاول مرة أخرى. Both are correct Arabic; mixing them makes the older messages sound more official than the product voice. Proposal: unify to the direct imperative, matching EN "Please try again" warmth without the notice-board tone.

| Key | Current Arabic | Proposal | Reason |
| --- | --- | --- | --- |
| `billing.payment_failure` | تعذّر إتمام عملية الدفع. يرجى التحقق من البيانات والمحاولة مرة أخرى. | تعذّر إتمام عملية الدفع. تحقق من البيانات وحاول مرة أخرى. | Direct imperative, matches rest of set |
| `message.error_unsupported_format` | صيغة هذا الملف غير مدعومة بعد. يرجى تجربة ملف آخر. | صيغة هذا الملف غير مدعومة بعد. جرّب ملفًا آخر. | Same |
| `message.error_upload_failed` | لم يكتمل الرفع. يرجى المحاولة مرة أخرى. | لم يكتمل الرفع. حاول مرة أخرى. | Same |
| `message.warning_text_accuracy` | قد لا يكون النص المستخرج دقيقًا بالكامل. يرجى مراجعته قبل الاستخدام. | قد لا يكون النص المستخرج دقيقًا بالكامل. راجعه قبل الاستخدام. | Same |
| `message.error_session_ended` | انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى. | انتهت الجلسة. سجّل الدخول مرة أخرى. | Same |
| `message.error_generic` | حدث خطأ من جانبنا. يرجى المحاولة مرة أخرى بعد قليل. | حدث خطأ من جانبنا. حاول مرة أخرى بعد قليل. | Same |
| `validation.passwords_mismatch` | كلمتا المرور غير متطابقتين. يرجى المحاولة مرة أخرى. | كلمتا المرور غير متطابقتين. حاول مرة أخرى. | Same |
| `validation.correct_fields` | يرجى تصحيح الحقول المميزة. | صحّح الحقول المميزة. | Same |
| `toast.upload_failed` | لم يكتمل الرفع. يرجى المحاولة مرة أخرى. | لم يكتمل الرفع. حاول مرة أخرى. | Same; stays identical to `message.error_upload_failed` |
| `toast.conversion_failed` | لم يكتمل التحويل. يرجى المحاولة مرة أخرى. | لم يكتمل التحويل. حاول مرة أخرى. | Same |
| `system.access_denied_heading` | يرجى تسجيل الدخول للمتابعة | سجّل الدخول للمتابعة | Heading in direct imperative, matches other headings |

EN values are unaffected. If Lead prefers keeping يرجى as the house style instead, the reverse unification (22 strings) is the larger change; the direct imperative is recommended because it matches the majority and the friendly target tone.

## Summary

- 879 Arabic strings checked: no dialect, no stiff officialese, non-blaming errors, consistent address.
- 11 keys share one formality mismatch (يرجى), listed above with proposals.
- No change applied; this report is draft.

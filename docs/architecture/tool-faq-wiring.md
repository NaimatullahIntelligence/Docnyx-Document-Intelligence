# Tool FAQ wiring (Stage 9E)

Tool pages now render a FAQ section from existing
dictionary pairs: faq.whatIs, faq.ocr, faq.convertHow,
faq.help (EN+AR, no placeholders).

Not wired, honestly: faq.formatsA and faq.limitA carry
runtime placeholders ({supported_formats}, {max_size},
{limit}, {plan}) and stay held until placeholder release
wires values with bidi isolation. faq.cvBuilder and
faq.testModeCharge belong to CV/pricing surfaces, not
every tool. The "Frequently asked questions" heading has
no dictionary key yet (same on landing/OS) — documented,
not invented.

# Decision impact tracker — DOCNYX — Documents Intelligence (Documents OS)

What happens the moment each decision arrives, so work starts immediately
with no re-planning. No option is chosen here, and no new copy or claim is
introduced. Baseline today: merge v8 879, pricing hold 18, placeholder
267, draft 1340, master index 2504. Every release below follows the same
mechanics unless stated otherwise: update the affected strings in the
source dictionary, rebuild and validate the index, regenerate the merge
set as the next version with a changelog of changed keys, refresh bundle
README and summary counts, and run QA sections A, B, and H plus the
wave-specific check named.

## Wave 1 — auth and upload facts (10 placeholder keys)

Decisions: password minimum length; verification/reset link expiry;
maximum upload file size; supported formats beyond PDF to DOCX.

- Keys that open: `validation.password_min_length`; the two verify-email
  expiry strings; the four file-too-large/dropzone size strings; the FAQ
  formats pair and unsupported-format strings. 10 placeholder keys move
  to final; placeholder 267 → 257.
- Files updated: source dictionary and index, next merge version and its
  changelog, bundle README/summary counts, decision checklist group
  status. The FAQ formats answer is written at release, listing only
  formats the product actually accepts.
- Release check: decided value identical in EN and AR, bidi isolation for
  size and expiry inside Arabic, format list agrees everywhere it appears
  (FAQ, both dropzones, error body). A mix rule for passwords needs one
  new validation string, written and approved before release.

## Wave 2 — support and email setup (25 releasable keys)

Decisions: support email address; response-time commitment;
maintenance-window practice; email sender identity; email link
destinations when the link lock lifts.

- Keys that open: Group D support 10 keys, then welcome/verify/reset
  email 15 keys once sender, links, and Wave 1 expiry are all in.
  Placeholder falls by up to 25 more, to 232 after Waves 1–2. Receipt
  email 5 keys stay held for Wave 5.
- Files updated: as above, plus the email strings' link placeholders
  wired to real destinations only when the link lock lifts.
- Release check: support address is actually monitored before it is
  published in copy; SPF/DKIM in place so verify/reset mail does not land
  in spam; expiry value in email matches the Wave 1 decision; no address
  appears anywhere while the link lock stands.

## Wave 3 — product options (26 placeholder keys)

Decisions: real keyboard shortcuts or none this release; which theme
options ship; language/region/date-time choices; accessibility options;
print and export formats.

- Keys that open: all 26 Group G keys. Placeholder 232 → 206 after
  Waves 1–3.
- Files updated: as above; shortcut help lists only combinations that
  work, checked against browser and screen-reader clashes and Arabic
  keyboard layouts.
- Release check: every listed option actually works in the product
  before its copy goes final; format list agrees with Wave 1 formats;
  accessibility intro claims no unconfirmed standard.

## OCR — one fact, any time (2 draft keys)

Decision: is OCR live or not.

- If live: `faq.ocr_question` and `faq.ocr_answer` are rewritten definite
  and final, with no accuracy or speed claim; draft 1340 → 1338, final
  grows by 2. If not live: nothing changes, and OCR is mentioned nowhere
  as a capability. `term.ocr` is final either way.
- Files updated: source dictionary, index, next merge version, bundle
  counts, journey map support step.
- Release check: wording matches what OCR actually does on the shipped
  surface, in both languages.

## Wave 4 — privacy gate (4 keys here, 300 draft behind it)

Confirmations, not options: storage, retention/deletion, sharing,
unsaved-work behaviour, undo window, real legal pages.

- Keys that open: unsaved-work note, undo window line, and the two
  terms/privacy agree lines, 4 keys. Placeholder 206 → 202; the two
  policy-note keys wait for Wave 5. Confirming the facts also unlocks
  writing, not auto-releasing, the 300 privacy/legal/security draft keys.
- Files updated: as above; any privacy wording is written fresh from the
  confirmed facts, never filled in from the draft skeleton alone.
- Release check: gate rule holds until facts are confirmed — no privacy,
  storage, retention, or sharing claim in either language; agree lines
  point at real pages, never placeholder or draft pages.

## Wave 5 — pricing gate (39 placeholder keys, 18 hold keys)

Decisions: pricing surface exists; plan count and names; prices,
currency, periods, tax; limits; benefits rows; payment provider and
method display; separately, leaving test mode and plan-change/cancel/
refund policy.

- Keys that open: Group A 36 plus Group B 3 placeholder keys, the 18
  pricing-hold keys join the merge set, receipt email 5 keys, and the
  2 policy-note keys. Placeholder falls to 156, the runtime-only values.
  Merge set grows past 879 for the first time.
- Files updated: as above, plus pricing-hold file retired into the
  changelog, journey map billing step, and every test-mode line reviewed
  together if, and only if, leaving test mode is separately decided.
- Release check: same decided price on page, checkout, invoice, and
  receipt; benefits list only shipped capability; masked payment method
  only, never a full number; pricing surface alone never changes
  test mode.

## Draft groups — ships, not now, or never (1340 draft keys)

Decision per surface in six groups: marketing/content/support 626,
privacy/legal/security 300 (behind Wave 4), workspace/collaboration 277,
billing/commerce 120 (behind Wave 5), command palette/photo editor 15,
OCR 2 (above).

- Keys that open: only surfaces marked ships, and only with real content
  or behaviour verified; the skeleton alone never ships. Not now leaves
  counts unchanged. Never retires the skeleton, recorded in the index and
  changelog, and draft count falls without final growing.
- Files updated: per surface, source dictionary, index, next merge
  version, bundle counts, journey map step, draft-groups brief status.
- Release check: real content in both languages with the same meaning,
  Wave 4 before any privacy-group claim, Wave 5 before any billing-group
  offer, aria labels attached to named controls and screen-reader
  checked for the command palette/photo editor group.

## End state if everything is answered

Placeholder 156 runtime-only values, wired per the wiring spec; draft
releases only where ships was marked and verified; pricing hold empty;
merge set is v8 plus every released key, each step changelogged. Until
an answer arrives, held copy stays as it is: no claim, no promise,
nothing published, film paused.

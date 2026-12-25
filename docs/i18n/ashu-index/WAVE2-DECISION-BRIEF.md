# Wave 2 decision brief — DOCNYX — Documents Intelligence (Documents OS)

Draft brief only. No option is chosen here, and no email address, time, or
policy below is a decision. Each question states what must be decided, which
keys it releases, and the common options, for Jan to decide.

Scope: Group D support (10 keys) + Group H email (20 keys) = 30 placeholder
keys. Approved copy locks stay in force: no pricing or privacy claim, link
later, access after approval with no timeline promise, billing in test mode
with no real charge. Nothing is published.

---

## Q1. Support email address (Group D + H)

- Decide: the one support address shown to users, or whether no public
  address is shown and help runs through the support form and guides only.
- Releases `{support_email}` in 6 keys: `faq.get_help_answer`,
  `system.server_error_body`, `support.error_body`, `support.email_line`,
  `email.welcome_footer`, `email.receipt_footer`. (`faq.get_help_question`
  has no placeholder and releases with its answer.)
- Common options: a dedicated support mailbox on the product domain; a
  general contact mailbox; form-and-guides only, which would need those 6
  strings reworded to drop the address rather than filled.
- Note: the address must be a mailbox that is actually monitored, because
  publishing it is a promise that mail sent there is read. The same decided
  value fills every key above, in both languages.

## Q2. Response-time commitment, if any (Group D)

- Decide: whether a response time is promised at all, and if so, what it is.
- Releases `{response_time_note}` in 2 keys: `support.form_intro`,
  `support.success_body`. (`support.success_body` also carries `{email}`,
  the user's own address, which the app fills at runtime; that part needs
  no decision.)
- Common options: no time promised, note removed and the two strings end
  after the first sentence; a soft aim such as replying within a stated
  number of business days; a firm commitment within a stated number of
  hours or days.
- Note: a stated time becomes a commitment users can hold the product to,
  so it should only be promised if support coverage can meet it on weekends
  and holidays too, or the wording says business days.

## Q3. Maintenance-window practice (Group D)

- Decide: whether maintenance is announced with a specific window, or the
  page stays general.
- Releases 3 keys: `system.maintenance_title`, `system.maintenance_heading`
  (no placeholder in either; they release with the body), and
  `system.maintenance_body`, which carries `{maintenance_window}`.
- Common options: show the planned window with date, start and end time,
  and timezone; show only an expected return time; no window at all, which
  would need the body reworded to a general "back soon" line.
- Note: if a window is shown, the format guide applies: unambiguous date,
  stated timezone, bidi isolation inside Arabic. A window that slips needs
  the page updated, or the stated time becomes wrong information.

## Q4. Email sender identity (Group H)

- Decide: the From name and sending address/domain for transactional email,
  and whether replies go to the support mailbox from Q1 or to a no-reply
  address.
- Releases: no copy key directly. All 20 `email.*` keys are written and
  waiting; sender setup is what lets them move from placeholder to final
  once Q5 is also answered: welcome (5), verify (5), reset (5), receipt (5).
- Common options: product name as From name with a sending address on the
  product domain; a named team sender; no-reply sending address with the
  support address in the footer, which the current footer copy already
  supports.
- Note: the sending domain needs its authentication records (SPF/DKIM) in
  place or verification and reset mail can land in spam, which breaks
  sign-up. That is a setup check for integration, not a copy change.

## Q5. Email link destinations (Group H)

- Decide: the base address the email buttons and links point to, when the
  link lock is lifted. Until then this stays "link later" per the approved
  locks, and no address is written into copy.
- Releases the link placeholders in: `email.verify_body`
  (`{verification_link}`), `email.reset_body` (`{reset_link}`), and the
  button destinations behind `email.welcome_button`, `email.verify_button`,
  `email.reset_button`, `email.receipt_button` (button labels themselves
  carry no placeholder).
- Common options: links to the production site once it exists; links to a
  staging address for testing only, swapped before launch. Either way the
  destination is configuration, not copy, so no string changes when it is
  set.
- Dependency: `{expiry_time}` in `email.verify_body` and `email.reset_body`
  uses the Wave 1 Q2 decision, so those two bodies release only when Wave 1
  Q2 and this question are both answered.

## Q6. Receipt email details (Group H, depends on Wave 5)

- Decide: nothing new in Wave 2 itself. The receipt keys are listed here so
  the count reconciles: `email.receipt_subject`, `email.receipt_heading`,
  `email.receipt_body`, `email.receipt_button`, `email.receipt_footer`.
- `{invoice_number}`, `{date}`, `{plan}`, and `{price}` in the subject and
  body are filled per receipt at runtime, but plan names and prices are
  Wave 5 decisions and billing stays in test mode, so the receipt email
  cannot go final before Wave 5. The test-mode line already in
  `email.receipt_body` ("no real charge was made") stays until billing
  leaves test mode by a separate decision.
- `email.receipt_footer` also waits on the Q1 support address.

---

## What answering Wave 2 releases

- Q1–Q3 answered: all 10 Group D keys can move to final.
- Q4–Q5 answered, with Wave 1 Q2: welcome, verify, and reset emails
  (15 keys) can move to final. Receipt email (5 keys) still waits on
  Wave 5 plan/price decisions and the test-mode position.
- Placeholder total: 267 now; Wave 1 (10) and Wave 2 Group D (10) and the
  15 releasable email keys would bring it to 232, with the 5 receipt keys
  held for Wave 5. Pricing hold (18), draft (1340), and merge set v8 (879)
  are not changed by Wave 2.
- Release checks when answers arrive: same decided value in EN and AR,
  bidi isolation for the support address and any window/expiry value inside
  Arabic, no response-time or maintenance wording stronger than what was
  decided, test-mode line untouched, then QA sections A, B, and H.

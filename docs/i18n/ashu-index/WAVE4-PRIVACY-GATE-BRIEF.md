# Wave 4 privacy-gate brief — DOCNYX — Documents Intelligence (Documents OS)

Confirmation brief only. No privacy claim and no policy is written here.
The approved lock stays exactly as it is: **no privacy claim without
storage, retention, and sharing confirmation.** This brief lists the facts
that must be confirmed first, so that any later copy says only what is
true. Nothing is published.

Scope: Group C, 6 placeholder keys, plus the related draft keys that wait
on the same facts. Each question states what must be confirmed and which
keys it releases. Answers are facts to verify, not options to pick from a
menu: if a fact is not yet true, the honest answer is "not confirmed yet"
and the gate stays closed for that part.

---

## Q1. Storage: where documents live

- Confirm: where uploaded and converted documents are stored, in which
  region or country, for how long by default, and whether storage differs
  for guests, free accounts, and paid accounts once plans exist.
- Also confirm: whether document contents are used for anything beyond
  providing the service to the user (for example training or analytics),
  and who inside the team can access stored documents, if anyone.
- Releases: no key on its own. This is the foundation fact: without it, no
  retention, sharing, or privacy wording can be written honestly at all.

## Q2. Retention and deletion

- Confirm: how long documents are kept; what happens at the document
  limit (kept, blocked, or removed); how long deleted items stay
  recoverable, if at all; what account deletion removes and how quickly;
  and whether backups keep copies after deletion, and for how long.
- Releases `{retention_note}` wording for `faq.limit_reached_answer` and
  `dashboard.limit_reached_body` (counted in Group A, released only when
  both the limit decision and this confirmation exist), and the draft
  `archive.retention_note`, `archive.empty_trash_body`,
  `account.delete_body`, and `account.delete_confirm_body` can be written
  for real once the behaviour is confirmed.
- Note: retention wording must match actual deletion behaviour, including
  backups. "Deleted" must not be promised if copies remain somewhere the
  wording does not mention.

## Q3. Sharing: who can see a shared document

- Confirm: whether sharing exists at all in this release; if it does, who
  can open a shared link (anyone with the link, or signed-in people only),
  whether links expire, whether the owner can revoke access, and whether
  viewers can download or only view.
- Releases: the draft sharing keys (`share.sharing_note`,
  `share.remove_body`, `sharing_permissions.intro`) can be written for
  real. They stay draft until the feature itself is confirmed; this brief
  does not confirm it.
- Note: sharing copy is a safety promise. If anyone with a link can open a
  document, the copy must say so plainly, in both languages, before a user
  creates the link.

## Q4. Unsaved work and session expiry

- Confirm: what happens to unsaved work when a session expires or a tab
  closes: kept as a draft, kept only on the device, or lost. Also confirm
  how long a session lasts before expiry.
- Releases: `session.unsaved_note` (`{unsaved_note}`), 1 of the Group C
  keys. The sentence is written after confirmation, to match the real
  behaviour.
- Note: until this is confirmed, no copy may promise that work is saved or
  recoverable.

## Q5. Undo window

- Confirm: how long undo stays available after delete, archive, move, or
  rename, and whether the window is the same for every action.
- Releases: `undo.expired_line` (`{undo_note}`), 1 of the Group C keys.
- Note: the stated window must be the real one. A longer promised window
  than the product gives would lose user work while telling them it is
  recoverable.

## Q6. Legal pages: terms and privacy

- Confirm: whether real terms and privacy pages exist, their addresses
  when the link lock is lifted, who the legal entity behind them is, and
  how users are told when the pages change.
- Releases: `auth.create_terms_line` and `checkout.terms_line`
  (`{terms_link}`, `{privacy_link}`), 2 of the Group C keys. The link text
  and destinations are set only when the pages are real.
- Note: an agree-to-terms line must never point at a placeholder, a draft,
  or a page that does not say what the line implies. The privacy page
  itself can only be written after Q1–Q3 are confirmed.

## Q7. Plan-change and cancellation policy sentences

- Confirm: what happens to documents and access when a plan changes or is
  cancelled, including any grace period. This is a Wave 5 pricing decision
  as well as a privacy-gate fact, so it is listed here for completeness
  and decided there.
- Releases: `pricing.faq_change_plan_answer` and
  `pricing.faq_cancel_answer` (`{policy_note}`), the remaining 2 Group C
  keys, only together with the Wave 5 decisions and the pricing-hold
  release. Billing stays in test mode until separately changed.

---

## Gate rule and what confirmation releases

- Until Q1–Q3 are confirmed, no privacy, storage, retention, or sharing
  claim is written anywhere, in either language. The gate is not a
  formality: copy written before confirmation would be a guess presented
  as a promise.
- Q4 and Q5 confirmed: `session.unsaved_note` and `undo.expired_line`
  (2 keys) can be written and go final.
- Q6 confirmed: the two terms lines (2 keys) can go final.
- Q7 is decided in Wave 5; its 2 keys release there, not here.
- Placeholder total: 267 now; Waves 1–3 releasable keys would bring it to
  206, and Wave 4's 4 keys here would bring it to 202, with the 2 policy
  keys held for Wave 5. Draft keys named above stay draft until their
  features are separately confirmed. Pricing hold (18), draft (1340), and
  merge set v8 (879) are not changed by Wave 4.
- Release checks when facts are confirmed: wording checked against the
  confirmed behaviour fact by fact, same meaning in EN and AR, no claim
  stronger than the confirmation, then QA sections A, B, and H.

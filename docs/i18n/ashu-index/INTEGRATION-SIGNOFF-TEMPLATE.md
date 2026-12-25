# DOCNYX — Documents Intelligence (Documents OS)
## Integration sign-off template — Chaandni, end of integration

Exact name lock above, without a full stop. Counts: merge v8 879, pricing hold 18, placeholder 267, draft 1340. No new claim; nothing published; film paused.

Fill this in at the end of the runbook (step 8). One sign-off per integration. Every line gets an actual result — a blank line means "not checked", never "passed". Failures and open flags are recorded, not hidden: a sign-off with honest open flags is a good sign-off.

## Sign-off block — copy and fill

```markdown
## Integration sign-off — <date>
- Integrated by: <name>
- Merge set: en.v8.json / ar.v8.json (879 keys each)

### 1. Manifest verification
- Files checked against CHECKSUM-MANIFEST.md: <n> of 58
- Result: <all match / mismatches flagged below>
- Mismatches (filename, expected vs actual hash/size): <list, or "none">

### 2. Counts as landed
- Keys merged EN: <n>   Keys merged AR: <n>   Parity: <yes/no>
- New to repo: <n>   Identical already: <n>   Conflicted: <n>
- Placeholder strings rendered anywhere: <none / list>
- Pricing keys reachable anywhere: <none / list>

### 3. Canonical aliasing
- Group A aliases applied: <n> of 130   Wording changed: <none / list>
- Groups B–E context keys kept separate: <50 / list any merged>

### 4. Runtime wiring
- Runtime keys wired: <n> of 156
- Checks: formatters/Western digits <pass/fail>, bidi isolation <pass/fail>,
  Arabic plurals 0/1/2/5/11/100 <pass/fail>, missing value hides element <pass/fail>,
  raw {placeholder} never renders <pass/fail>

### 5. QA checklist A–J (per section)
- A counts/parity: <pass/fail>    B placeholders: <pass/fail>
- C pricing hold/test-mode: <pass/fail>   D name lock/definition: <pass/fail>
- E taglines/SEO: <pass/fail>    F terminology: <pass/fail>
- G canonical mapping: <pass/fail>   H runtime/bidi: <pass/fail>
- I layout/wrap: <pass/fail>     J accessibility: <pass/fail>
- Failures (section, key, expected vs actual): <list, or "none">

### 6. Accessibility pass on real controls
- Keyboard-only EN/AR: <pass/fail>   Screen reader EN/AR: <pass/fail>
- Label-in-name mismatches: <list, or "none">

### 7. Open conflict flags
- Open flags: <n> (flag numbers and keys; "none" is a valid result)
- Each open flag waits for Lead decision; nothing overwritten.

### 8. What stayed out, by decision
- Pricing hold: 18 keys out until Wave 5 — confirmed <yes/no>
- Placeholder: 267 keys out until waves answer — confirmed <yes/no>
- Draft: 1340 keys out until surfaces marked ships — confirmed <yes/no>
- Unification register: 3 placeholder + 56 draft keys not yet applied — confirmed <yes/no>
- OCR wording not presented as a capability — confirmed <yes/no>
- Test-mode lines verbatim, billing still test mode — confirmed <yes/no>

### 9. Lead sign-off
- Lead decision:
- Date:
```

## Rules

- **Actuals only.** Every number is what landed, not what was planned. If fewer than 879 keys merged because conflicts are open, say so — that is the correct state, not a failure to hide.
- **No silent pass.** A section not run is marked "not run" with the reason, never left blank and never marked pass.
- **Failures carry detail.** Section, key, expected, actual — the same shape as the conflict flag template.
- **Open flags travel with the sign-off.** The flag list is attached or linked; a sign-off that omits open flags is incomplete.
- **Lead space stays empty** until Lead fills it. Integration is signed off when Lead decides, not when the form is filled.
- **Re-sign after changes.** If anything merges after this sign-off (a decided flag, a wave release), a new sign-off records the new counts; the old one stays as history.

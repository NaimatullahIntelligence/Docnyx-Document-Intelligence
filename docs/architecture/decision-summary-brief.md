# Decision Summary Brief (Stage 5Q)

Date: 2026-12-25. Product: **DOCNYX — Documents Intelligence
(Documents OS)**. Every item below is Naimat's decision; none is
assumed or pre-decided here. Placeholders stay in copy until he
decides.

## Billing and plans

1. **Plan names and prices** — code has free/career/pro with
   placeholder test prices (0 / 900 / 1900 cents per month).
   Final names, prices and limits are undecided.
2. **Payment provider + currency** — test-mode adapter only;
   live keys/charges are locked out until Stage 4. Provider and
   currency undecided; copy keeps `{plan}`, `{price}`,
   `{currency}`, `{policy_note}` placeholders.
3. **Billing UI visual verdict** — `/settings/billing` built and
   dictionary-wired; Naimat's visual check is pending.

## Infrastructure

4. **Production Neon project** — Frankfurt `docnyx-prod` vs the
   claimed Ideavo-provisioned US East project. One must be chosen;
   data must not split across both. No migration applied yet
   (`0003`–`0005` generated only).
5. **Stage 4 activation, last** — deployment, domain, publishing
   and monetisation activation happen only on Naimat's explicit
   go-ahead, after the decisions above. Oracle remains excluded;
   zero budget / free tiers until revenue.

## Engineering decisions (briefs ready)

6. **ESLint** — broken on 10.9.1; brief recommends pinning 9.x
   (`eslint-decision-brief.md`, 5O). No change executed.
7. **xlsx** — 0.18.5 parser risk; brief recommends vendor CDN
   0.20+ pin or `exceljs` before launch (`xlsx-risk-brief.md`,
   5P). No change executed.

## Also gated, not decisions to rush

Phase 0 Arabic OCR benchmark (Naimat's go-ahead only); CSP
enforcement after the report-only window; Arabic copy for
surfaces still English-only (Ashu keys needed, none invented);
film remains paused by order.

## Verified

Brief only. Typecheck, full smokes (i18n 949 keys, contract), and
`next build` re-run green for this chunk.

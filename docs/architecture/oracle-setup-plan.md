# Oracle setup plan — DOCNYX

Status: **plan only. No console action, no Apply, no retry has been run.**
Prepared after a relayed decision change; the previous explicit stop
("Mat Karu. Bas", 2026-12-23, after 15+ out-of-capacity tries) means
the first console action needs Naimat's own confirmation, not a relay.

## Known state (from prior verified work)

- Tenancy `nexoradigitalplus01`, home region Saudi Arabia West
  (Jeddah), AD-1, Free Trial. **Never click Upgrade / Pay As You Go.**
- Network resources already exist (free). No VM exists; no charge
  has occurred.
- Saved stack `instance-docnyx`: Ubuntu 24.04 Minimal aarch64,
  150 GB boot volume, but shape hardcoded **1 OCPU / 6 GB** in its
  Terraform — must become **2 OCPU / 12 GB** before any Apply.
- Both SSH key files are saved on Naimat's phone. Keys, passwords,
  wallet files and secrets never travel through chat.
- Neon: two free projects exist (`docnyx-prod` Frankfurt PG18 and the
  claimed Ideavo database US East PG17). Production choice is still
  Naimat's decision; do not split data across both.
- Full runbook already exists: `docs/DEPLOYMENT.md` (Docker + Caddy
  HTTPS + Neon). Migration checklist:
  `docs/architecture/migration-apply-checklist.md`.

## Steps, in order, with gates

1. **Gate 0 — confirmation.** Naimat confirms in his own words that
   the Oracle stop is lifted. Until then: plan only.
2. **Fix the stack shape** to 2 OCPU / 12 GB (console edit by whoever
   is signed in; no secret needed to describe the change).
3. **One Apply attempt** for the A1.Flex instance with public IPv4.
   Out-of-capacity is expected behaviour in Jeddah AD-1; agree a
   retry budget (attempts/day) before starting, so it never becomes
   another 15-try loop. No AMD micro placeholder, one tenancy only.
4. **Network:** VCN security list + host firewall open 22/80/443
   only (runbook section 3). SSH restricted to key auth.
5. **VM bootstrap:** apt update, Docker, git, ufw, timezone UTC,
   hostname `docnyx` (runbook section 2).
6. **Secrets, secure path only:** Neon pooled/direct URLs,
   `BETTER_AUTH_SECRET`, and any provider keys go directly into the
   VM `.env` by Naimat (or via Secure Vault flow) — never chat,
   never committed. Billing stays test-mode inert; no live keys.
7. **Gate 1 — separate order required** before production migration
   (0003-0005), deployment, domain/DNS, or any live billing. Setup
   of an empty VM is not deployment.
8. **Verification after any future deploy order:** Docker build on
   ARM, Caddy HTTPS, `/api/health`, live smoke suite, email
   round-trip — each reported verified / not-run separately.

## What can be done with no secret at all

- This plan, runbook checks, shape/stack review from screenshots
  (with secrets cropped out), retry-budget agreement, Neon choice
  preparation, DNS name shortlist (free DDNS works for Caddy).

## What only Naimat can supply, securely

- Oracle console sign-in (his account, his device/browser).
- SSH private key use from his phone/PC — file itself never shared.
- Neon connection strings and auth secret into the VM `.env`.
- Decisions: Neon production project, domain/DDNS name, retry budget,
  and the separate Gate 1 order for migration/deployment.

# Deploying DOCNYX on Oracle Always Free + Neon

A complete, zero-budget production setup: one Oracle Cloud **Always Free** ARM VM
running the app in Docker, **Neon Free** PostgreSQL for the database, and
**Caddy** for automatic HTTPS. Nothing here requires a paid service, an AI key,
or a managed container platform.

> This runbook targets **Ubuntu 24.04 aarch64** on an Ampere A1 shape
> (`VM.Standard.A1.Flex`, 2 OCPU / 12 GB) — within Oracle's free allowance
> (4 OCPU / 24 GB total, 200 GB block volume). Commands assume the `ubuntu`
> user with sudo. Replace `YOUR_DOMAIN` and `YOUR_VM_IP` everywhere.

---

## 0. What you need

| Item | Cost | Notes |
| --- | --- | --- |
| Oracle Cloud account + Always Free A1 VM | free | 2 OCPU / 12 GB is well inside the free allowance. |
| Neon account + Free project | free | Postgres with pooled + direct connection strings. |
| Domain name | optional | A free DDNS name (e.g. DuckDNS) works; Caddy only needs a DNS name. |
| GitHub access | free | Public repo, or a deploy key / PAT for a private one. |

> Caddy obtains a Let's Encrypt certificate for a **hostname**, not an IP. If you
> have no domain, create a free DuckDNS subdomain pointing at `YOUR_VM_IP` and use
> that as `YOUR_DOMAIN`.

---

## 1. Neon Postgres

1. Create a project at <https://console.neon.tech> in the region closest to your VM.
2. Open **Connect** and copy **both** connection strings:
   - **Pooled** — the host contains `-pooler`. This is `DATABASE_URL` for the app.
   - **Direct** — no `-pooler` in the host. This is `DATABASE_URL_UNPOOLED` for migrations.
   - Keep `?sslmode=require` at the end of both.
3. Save them somewhere safe; you will put them in `.env` in step 5.

Why two URLs: the app opens a small connection pool per container and the pooled
endpoint (PgBouncer) keeps you under Neon's connection limits. DDL and advisory
locks during migrations need a direct session, so drizzle-kit uses
`DATABASE_URL_UNPOOLED` and falls back to `DATABASE_URL` only if it is unset.

**Free-tier watchpoints:** Neon's free plan is metered on storage and **compute
hours (CU-hours)**, and compute auto-suspends when idle. Keep the app's pool small
(it is capped at 5), and avoid long-running cron jobs against the database. The
`/api/health` probe runs `select 1` every 30 s via the container health check,
which keeps the compute awake — that is intentional in production but is a cost
to watch on the free tier. Check current Neon plan limits before launch.

---

## 2. Create the Oracle VM

1. **Compute → Instances → Create instance.**
2. Image: **Ubuntu 24.04** (aarch64). Shape: **VM.Standard.A1.Flex**, 2 OCPU,
   12 GB memory. Boot volume: 50–100 GB (free allowance is 200 GB total).
3. Under **Networking**, assign a **public IPv4 address** and note it.
4. Download the SSH private key when prompted.
5. Create or reuse a VCN with a public subnet.

Create a DNS **A record** for `YOUR_DOMAIN` → `YOUR_VM_IP` now, so the certificate
can be issued later.

```bash
chmod 600 ~/ssh-key-*.key
ssh -i ~/ssh-key-*.key ubuntu@YOUR_VM_IP
```

On the VM:

```bash
sudo apt update && sudo apt -y upgrade
sudo apt -y install ca-certificates curl gnupg git ufw
sudo timedatectl set-timezone UTC
sudo hostnamectl set-hostname docnyx
```

Optional 2 GB swap (useful during Docker builds on a 12 GB box is rarely needed,
but harmless):

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

---

## 3. Open the firewall (two layers)

Oracle blocks traffic in **two** places. Both must allow 80/443.

### 3a. VCN Security List / Network Security Group

In the OCI console: **Networking → VCN → Security Lists → Default Security List →
Add Ingress Rules**:

| Source | IP protocol | Destination port | Purpose |
| --- | --- | --- | --- |
| `0.0.0.0/0` | TCP | 22 | SSH |
| `0.0.0.0/0` | TCP | 80 | ACME HTTP challenge + HTTP→HTTPS redirect |
| `0.0.0.0/0` | TCP | 443 | HTTPS |

### 3b. Host firewall (Oracle Ubuntu images ship with restrictive iptables)

```bash
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw --force enable

# Oracle's default iptables rules also drop 80/443. Insert accept rules before
# the REJECT rule and persist them.
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo netfilter-persistent save
```

> If `netfilter-persistent` is missing, install `iptables-persistent` (accept the
> prompts) and re-run the save command.

---

## 4. Install Docker Engine

```bash
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg \
  | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg

echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] \
https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable" \
  | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

sudo apt update
sudo apt -y install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

sudo usermod -aG docker ubuntu
newgrp docker    # or log out and back in
docker compose version
```

---

## 5. Clone the repository

```bash
cd ~
git clone https://github.com/NaimatullahIntelligence/Docnyx-Document-Intelligence.git docnyx
cd docnyx
```

For a **private** repo, either add a read-only **deploy key**
(**Repo → Settings → Deploy keys**) and clone with the SSH URL, or use a
fine-grained PAT. Do not paste tokens into shell history on a shared machine:

```bash
git clone https://<username>:<token>@github.com/NaimatullahIntelligence/Docnyx-Document-Intelligence.git docnyx
```

---

## 6. Create `.env`

```bash
cd ~/docnyx
cp .env.example .env
chmod 600 .env
openssl rand -base64 32        # copy the output into BETTER_AUTH_SECRET
nano .env
```

Every variable, and whether you must set it:

| Variable | Required | Example / how to get it | What it does |
| --- | --- | --- | --- |
| `PORT` | no | `3000` | Container listen port. Compose already sets `3000`; leave it. |
| `HOSTNAME` | no | `0.0.0.0` | Container bind address. Compose sets it. |
| `BETTER_AUTH_SECRET` | **yes** | `openssl rand -base64 32` | Signs session cookies. Missing/weak values are rejected by the startup check in production. |
| `BETTER_AUTH_URL` | **yes** | `https://YOUR_DOMAIN` | Public origin for auth callbacks, trusted origins and cookie domain. Must be the exact HTTPS origin (no trailing slash, no path). |
| `NEXT_PUBLIC_SITE_URL` | **yes** | `https://YOUR_DOMAIN` | Canonical URLs, OG images, sitemap and robots. **Baked at build time** — set it before the first `docker compose build`. |
| `TRUSTED_ORIGINS` | no | `https://www.YOUR_DOMAIN` | Extra origins allowed to call the auth API, comma-separated. |
| `DATABASE_URL` | **yes** | Neon **pooled** string (`-pooler` host) | Runtime connection string. |
| `DATABASE_URL_UNPOOLED` | **yes** | Neon **direct** string | Migrations only (DDL / advisory locks). |
| `TRUST_PROXY` | **yes behind Caddy** | `true` | Trusts `X-Forwarded-For` / `X-Real-IP` for rate-limit identity. Never set it if the app is directly exposed. |
| `AI_PROVIDER` | no | `groq` \| `openai` \| `together` \| `ollama` | Chooses the AI provider. All document tools work without it. |
| `AI_API_KEY` | no | provider key | Enables AI summarise/translate/chat and optional AI OCR escalation. |
| `AI_BASE_URL` | no | e.g. `https://api.groq.com/openai/v1` | Override the provider base URL (OpenAI-compatible). |
| `AI_MODEL` | no | e.g. `llama-3.3-70b-versatile` | Text model name. |
| `AI_VISION_MODEL` | no | e.g. `gpt-4o-mini` | Vision model for AI OCR escalation; must accept image input. |
| `RATE_LIMIT_MAX` | no | `60` | Per-IP request budget per window on processing routes. |
| `RATE_LIMIT_AI_MAX` | no | `12` | Per-IP AI request budget per window. |
| `RATE_LIMIT_WINDOW_SECONDS` | no | `60` | Rate-limit window length. |
| `AI_DAILY_BUDGET` | no | `200` | Global daily AI-call ceiling, regardless of IP. Your main cost guard if you add a key. |
| `RESEND_API_KEY` | no | from <https://resend.com> | Sends verification / password-reset email. |
| `EMAIL_FROM` | no | `DOCNYX <no-reply@YOUR_DOMAIN>` | Sender for Resend/webhook mail. **Quote values containing spaces.** |
| `EMAIL_WEBHOOK_URL` | no | `https://…` | Generic JSON mail webhook (alternative to Resend). |
| `EMAIL_WEBHOOK_TOKEN` | no | random string | Bearer token sent to the mail webhook. |
| `OCR_CACHE_PATH` | no | `/app/.cache/tessdata` | Tesseract language-data cache. The compose volume already maps `/app/.cache`; the default works. |
| `GROQ_API_KEY`, `TOGETHER_API_KEY` | no | provider keys | Provider-specific aliases, if you prefer them over `AI_API_KEY`. |

Minimal production set (no AI):

```dotenv
PORT=3000
HOSTNAME=0.0.0.0
BETTER_AUTH_SECRET=<openssl rand -base64 32>
BETTER_AUTH_URL=https://YOUR_DOMAIN
NEXT_PUBLIC_SITE_URL=https://YOUR_DOMAIN
DATABASE_URL=postgresql://…-pooler…/docnyx?sslmode=require
DATABASE_URL_UNPOOLED=postgresql://…/docnyx?sslmode=require
TRUST_PROXY=true
```

Notes:

- **Mail is optional.** With no transport configured, verification is not
  enforced and reset links are printed to `docker compose logs app`. For a real
  deployment, configure Resend (free tier) or a webhook.
- **AI is optional.** Without a key, summarise/translate fall back to a
  deterministic extractive mode; every conversion, PDF, OCR, table, entity,
  classification and comparison tool works regardless.
- Quote any value containing spaces (`EMAIL_FROM="DOCNYX <no-reply@…>"`).

---

## 7. Apply database migrations

Drizzle migrations live in `drizzle/`. Run them **before** starting the new app
version. Two equivalent options:

### Option A — from your laptop (recommended)

```bash
git clone https://github.com/NaimatullahIntelligence/Docnyx-Document-Intelligence.git
cd Docnyx-Document-Intelligence
bun install --frozen-lockfile
DATABASE_URL_UNPOOLED='postgresql://…direct…/docnyx?sslmode=require' bun run db:migrate
```

### Option B — from the VM

```bash
curl -fsSL https://bun.sh/install | bash
source ~/.bashrc
cd ~/docnyx
bun install --frozen-lockfile
bun run db:migrate          # reads DATABASE_URL_UNPOOLED from .env
```

`drizzle.config.ts` prefers `DATABASE_URL_UNPOOLED` and falls back to
`DATABASE_URL`. Check the Neon **Tables** view afterwards — the auth, library and
related tables should exist.

> Take a backup before the first migration and before any future migration that
> might change data: see [Backup and restore](#backup-and-restore).

---

## 8. Build and start the app

```bash
cd ~/docnyx
docker compose build --pull
docker compose up -d
docker compose ps
docker compose logs -f app
```

The build runs `bun run build`; it does **not** need `DATABASE_URL` (all
DB-backed pages are dynamic). The startup check validates the required
production variables and refuses to boot if any are missing.

The container listens on `127.0.0.1:3000` only. Do not expose 3000 publicly.

---

## 9. Caddy with automatic HTTPS

Install Caddy from the official repository:

```bash
sudo apt -y install debian-keyring debian-archive-keyring apt-transport-https
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' \
  | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' \
  | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt update && sudo apt -y install caddy
```

Create `/etc/caddy/Caddyfile`:

```caddyfile
YOUR_DOMAIN {
    encode zstd gzip
    reverse_proxy 127.0.0.1:3000
}
```

```bash
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy     # or: sudo systemctl restart caddy
sudo journalctl -u caddy -f
```

Caddy obtains and renews the certificate automatically once DNS points at the VM
and ports 80/443 are open. Verify:

```bash
curl -I https://YOUR_DOMAIN
```

---

## 10. Verify the deployment

```bash
# Inside the VM — app + database readiness (expect {"ok":true,"db":"up",…})
curl -fsS http://127.0.0.1:3000/api/health

# Through Caddy — TLS and proxy
curl -fsS https://YOUR_DOMAIN/api/health
curl -fsS https://YOUR_DOMAIN/robots.txt
curl -fsS https://YOUR_DOMAIN/sitemap.xml | head
```

`/api/health` returns HTTP 503 with `db:"down"` if Neon is unreachable or the
connection string is wrong; Docker's health check will mark the container
unhealthy.

---

## 11. First-boot smoke checklist

Run through this once on every fresh deployment (and after major upgrades):

- [ ] `https://YOUR_DOMAIN/` — home page renders, no console errors.
- [ ] `https://YOUR_DOMAIN/tools` — all tools listed; the search / ⌘K palette opens.
- [ ] **PDF to Word** (`/tools/pdf-to-word`) → *Try a synthetic sample* → a `.docx`
      downloads and opens with the bilingual text.
- [ ] **OCR PDF** (`/tools/ocr-pdf`) → sample invoice → searchable PDF/text
      returned; Arabic and Latin text present.
- [ ] **OCR Image** (`/tools/ocr-image`) → sample PNG → text returned.
- [ ] `https://YOUR_DOMAIN/cv/builder` — builder loads and a CV exports.
- [ ] `https://YOUR_DOMAIN/cv/import` → *Try with a sample CV* → fields populate.
- [ ] **Sign up** with a real address. With mail configured, the verification link
      arrives; without it, the account signs in directly.
- [ ] `https://YOUR_DOMAIN/api/health` returns `{"ok":true}`.
- [ ] `https://YOUR_DOMAIN/manifest.webmanifest`, `/api/og?title=Test` and
      `/offline` respond.
- [ ] `docker compose ps` shows `healthy`.

---

## 12. Updating

```bash
cd ~/docnyx

# Keep the last known-good image for rollback.
docker image tag docnyx:latest docnyx:previous 2>/dev/null || true

git pull --ff-only
# If drizzle/ changed, run migrations first (step 7).
docker compose build --pull
docker compose up -d
docker compose ps
docker compose logs --tail=100 app
```

Optional housekeeping (frees disk):

```bash
docker image prune -f
docker builder prune -f
```

---

## 13. Logs and health

```bash
docker compose logs -f app                 # app stdout/stderr
docker compose logs --tail=200 app
docker stats --no-stream                  # CPU / memory
sudo journalctl -u caddy -f               # TLS + proxy logs
curl -fsS http://127.0.0.1:3000/api/health
```

The compose file caps container logs at 10 MB × 3 files, so logs will not fill the
disk.

---

## 14. Backup and restore

Neon keeps point-in-time history on its own, but take your own portable dumps.

Install the client once:

```bash
sudo apt -y install postgresql-client
mkdir -p ~/backups
```

`~/bin/docnyx-backup.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail
ENV_FILE="$HOME/docnyx/.env"
DB_URL="$(grep '^DATABASE_URL_UNPOOLED=' "$ENV_FILE" | cut -d= -f2- | tr -d '"')"
STAMP="$(date -u +%Y-%m-%d)"
pg_dump "$DB_URL" --format=custom --no-owner --no-acl \
  --file="$HOME/backups/docnyx-$STAMP.dump"
# Keep 14 daily dumps.
find "$HOME/backups" -type f -name 'docnyx-*.dump' -mtime +14 -delete
```

```bash
chmod +x ~/bin/docnyx-backup.sh
~/bin/docnyx-backup.sh
ls -lh ~/backups
```

Daily cron at 03:00 UTC:

```bash
( crontab -l 2>/dev/null; echo "0 3 * * * $HOME/bin/docnyx-backup.sh >> $HOME/backups/backup.log 2>&1" ) | crontab -
```

**Restore** (always test into a scratch Neon database/branch first):

```bash
pg_restore --clean --if-exists --no-owner --no-acl \
  --dbname "$DATABASE_URL_UNPOOLED" ~/backups/docnyx-2026-01-15.dump
```

Copy dumps off the VM periodically (e.g. `scp` to your laptop) so a lost VM does
not take the backups with it. The dumps contain account data — treat them as
secrets.

---

## 15. Rollback

**App rollback (image):**

```bash
cd ~/docnyx
docker image tag docnyx:previous docnyx:latest
docker compose up -d --no-build
docker compose ps
```

**App rollback (source):**

```bash
git checkout <previous-good-sha>
docker compose build
docker compose up -d
```

**Database:** Drizzle migrations are forward-only. If a bad migration shipped,
restore the pre-migration dump (section 14) into the database, then redeploy the
matching app version. This is why you take a dump before migrating.

---

## 16. Zero-budget notes

**Stays free**

- Oracle Always Free A1 compute (up to 4 OCPU / 24 GB total), 200 GB block
  storage, and a reserved public IPv4 while attached. Using 2 OCPU / 12 GB
  leaves headroom for a second small VM or a rebuild.
- Neon Free Postgres (metered; see below), Caddy + Let's Encrypt TLS, Docker,
  GitHub Actions for a public repo, and a free DDNS name (DuckDNS).
- All document processing runs inside the container: no per-page API costs, and
  AI stays optional.

**Watch these meters**

- **Neon CU-hours and storage.** Compute auto-suspends when idle, but the 30 s
  health probe keeps it warm. If cost matters more than instant response, raise
  the health-check interval and accept a cold start.
- **Neon connection count.** Keep the app pool at 5 (already configured) and use
  the pooled URL at runtime.
- **Oracle idle reclamation.** Oracle may reclaim Always Free compute that looks
  idle. Keep the VM patched and monitored; upgrading the tenancy to Pay As You Go
  (while staying inside free limits) removes the idle-reclaim risk without a
  monthly bill for these resources.
- **GitHub Actions minutes.** Free for public repositories; private repos draw
  from the monthly free minutes. The CI job runs typecheck plus server-free
  smokes and typically finishes in a few minutes.
- **AI spend.** If you add a provider key, `RATE_LIMIT_AI_MAX` and
  `AI_DAILY_BUDGET` are your guards. Without a key there is nothing to spend.
- **Disk.** Prune old images/builds occasionally; OCR language data lives in the
  `docnyx-cache` volume.

---

## 17. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Container exits immediately | Startup env check failed | `docker compose logs app` shows the missing variable; fix `.env`, then `docker compose up -d`. |
| `/api/health` returns 503 | Neon unreachable / wrong URL | Confirm `DATABASE_URL` is the **pooled** string with `?sslmode=require`; test from the VM with `psql`. |
| `502 Bad Gateway` from Caddy | App not listening yet / crashed | `docker compose ps`, `docker compose logs app`; wait for `healthy`. |
| Certificate not issued | DNS not pointing at VM, or 80/443 blocked | Check `dig YOUR_DOMAIN`, the OCI Security List, and `sudo iptables -L`. |
| Login loops / cookie rejected | `BETTER_AUTH_URL` does not match the browser origin | Set it to the exact `https://YOUR_DOMAIN`; clear cookies and retry. |
| Rate limits apply to everyone | Proxy headers not trusted | Set `TRUST_PROXY=true` in `.env` and restart. |
| OCR downloads fail | Cache volume not writable | Ensure the `docnyx-cache` volume is mounted; check `OCR_CACHE_PATH`. |
| Build runs out of memory | Other processes on a small VM | The A1 12 GB shape is ample; stop other builds, or add swap. |
| Every request is slow | Neon compute cold start | Expected after auto-suspend; the health probe normally keeps it warm. |

---

## 18. Security checklist

- `.env` is `chmod 600` and never committed (it is git-ignored).
- Only 22/80/443 are open; port 3000 binds to `127.0.0.1`.
- `TRUST_PROXY=true` **only** because Caddy is in front.
- `BETTER_AUTH_SECRET` is 32+ random bytes and unique to this deployment.
- SSH uses key auth; consider disabling password auth and restricting 22 to your IP.
- Keep Ubuntu, Docker and Caddy patched (`sudo apt upgrade`, `docker compose build --pull`).
- Rotate any leaked key; rotate `BETTER_AUTH_SECRET` only deliberately (it signs
  everyone out).

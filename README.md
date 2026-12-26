# Alcoholics Anonymous Indonesia (`aa-indonesia.org`)

Modern bilingual (English & Bahasa Indonesia) public website + role-based meeting manager + invite-only Orkut-style members' community.

## Key Features
- **Public Newcomer Site (`/en`, `/id`):** Instant meeting finder, "Next Upcoming Meeting", WIB/WITA/WIT timezone labels, free OpenStreetMap + "Open in Google Maps" links (optional `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`), downloadable PDF schedule (`/api/meetings/pdf`), Al-Anon & Loners pages, legacy `.htm` 301 redirects.
- **Trusted Servant Meeting Management (`/dashboard/meetings`):** Role-based schedule editing (`ADMIN` / `SECRETARY`), member suggestion queue, full audit log with 1-click rollback, optional Zoom Server-to-Server OAuth, and 1-tap WhatsApp Group announcement generator.
- **Orkut-Style Private Community (`/community`):** Invite-code or trustee approval gate, **100% anonymous by default** profiles (Ghost Mode + per-field privacy toggles), Scrapbook walls, owner-approved Gratitude Notes, Communities with Forums & Polls, Bookshelf, Photo Albums, safe YouTube/Vimeo embeds, and Moderation reports (`/admin`).

## Quick Start
```bash
cp .env.example .env
npm install
npx prisma db push
npm run db:seed
npm run dev
```

Open `http://localhost:3000`.

### Seeded Demo Accounts (Change Passwords Immediately in Production!)
- **Admin Trustee:** `trustee@aa-indonesia.local` / `OneDayAtATime2026!`
- **Jakarta Secretary:** `secretary@aa-indonesia.local` / `OneDayAtATime2026!`
- **Member:** `member@aa-indonesia.local` / `OneDayAtATime2026!`
- **Invite Codes:** `JAKARTA-ONEDAY`, `INDONESIA-AA`

## Continuity & Handover
See [`docs/HANDOVER.md`](docs/HANDOVER.md) and [`docs/KEYS_TO_THE_KINGDOM_TEMPLATE.md`](docs/KEYS_TO_THE_KINGDOM_TEMPLATE.md).

## Production Deployment & Data Safety Rules (CRITICAL)

> **NEVER run raw `rsync` to production without excluding database and secret files.**
> Always deploy using [`scripts/deploy.sh`](scripts/deploy.sh):
> ```bash
> ./scripts/deploy.sh
> ```

### Where Production Data Lives
- **SQLite Database (`prisma/dev.db`):** Stores user accounts, meetings, community posts, polls, and `SiteSetting` rows.
- **Encrypted Secrets Vault (`.secrets-vault.json`):** Stores an AES-256-GCM encrypted backup of all `/admin/api-keys` credentials (Google Maps, Zoom, Microsoft Teams, SMTP/Resend). If a key is ever missing from `SiteSetting`, the app automatically restores it from `.secrets-vault.json`.
- **Kademlia DHT Cluster (`kademlia-data/` across `kademlia-node1`, `kademlia-node2`, `kademlia-node3`):** Stores encrypted uploaded media (photos and videos) distributed across the 3 DHT nodes; user accounts and relational tables are stored in `prisma/dev.db`.
- **Environment File (`.env`):** Stores `AUTH_SECRET`, `MEDIA_ENCRYPTION_KEY`, `DATABASE_URL`, and `NEXT_PUBLIC_SITE_URL`.

### What `scripts/deploy.sh` Guarantees
1. Automatically backs up production `prisma/dev.db` to `prisma/backups/dev.db.YYYYMMDD-HHMMSS` **before** syncing any files.
2. Strictly excludes `prisma/dev.db*`, `prisma/backups`, `.secrets-vault.json`, `.env`, and `kademlia-data` from `rsync --delete` so production users, posts, media, and encrypted API keys are **never overwritten**.
3. Runs `npm install`, `npx prisma db push`, `npm run build`, and `pm2 restart aa-indonesia --update-env`.


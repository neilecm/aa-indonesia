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

# A.A. Indonesia — Developer & Web Servant Handover Guide

This application is intentionally built with standard, minimal dependencies so any future volunteer developer can run, back up, and transfer it in minutes.

## Tech Stack
- **Framework:** Next.js (App Router, TypeScript, Tailwind CSS)
- **Database:** Prisma ORM + SQLite (`prisma/dev.db` by default; switch `provider = "postgresql"` in `prisma/schema.prisma` for Postgres/Supabase/Neon)
- **Maps:** Free Leaflet + OpenStreetMap (no API key needed) + optional `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`
- **Auth:** HTTP-only signed JWT cookies (`jose`) + `bcryptjs`

## Quick Local Setup
```bash
cp .env.example .env
npm install
npx prisma db push
npm run db:seed
npm run dev
```

## Backup & Restore (SQLite)
- **Backup:** Copy `prisma/dev.db` (and `public/uploads/`) to encrypted cloud storage weekly.
- **Restore:** Stop server, replace `prisma/dev.db`, restart server.

## Rotating Web Servants
1. Add the incoming servant as an `ADMIN` in `/dashboard` and in the GitHub Organization + Bitwarden vault.
2. Walk through updating a meeting, approving a member, and backing up the database.
3. Once confirmed, rotate the outgoing servant out of admin access.

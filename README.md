# Lineage — Family Tree Platform

A private, multi-tenant family tree, media archive, and event timeline app.

## Stack

- **Next.js 16** (App Router, Server Actions) + **TypeScript** + **Tailwind CSS v4**
- **SQLite** via **better-sqlite3** + **Drizzle ORM** — zero external config; swap for Postgres later by changing the Drizzle dialect, since the schema and queries are portable
- **Auth**: bcrypt password hashing + JWT session cookies (httpOnly, 7-day expiry)
- **File storage**: local filesystem under `storage/media/`, served through an access-controlled API route (`/api/media/[familyId]/[fileName]`) that checks family membership before returning any file
- No external services, no paid APIs, no AI APIs used for app functionality

## Getting started

```bash
npm install
cp .env.example .env      # then edit SESSION_SECRET to a long random string
npm run db:migrate        # creates data/familytree.db and applies the schema
npm run dev                # http://localhost:3000
```

For a production build:

```bash
npm run build
npm run start
```

## What's implemented

- **Auth**: signup, login, logout, forgot/reset password, protected routes, session management.
  Since no email provider is configured, verification and password-reset links are printed to the
  server console instead of emailed — copy the printed URL to test those flows.
- **Multi-tenant families**: every family is fully data-isolated. `familyMemberships` ties users to
  families with a role (`owner > admin > editor > member > viewer`); every server action calls
  `assertPermission()` before touching data — authorization is never left to the client.
- **Family tree**: add/edit/archive members, parent-child and spouse relationships, an interactive
  pan/zoom canvas laid out by computed generation, and derived (not stored) sibling relationships.
- **Member profiles**: full bio, dates, birthplace, occupation, education, contact info, relationships,
  linked events, and tagged photos.
- **Media**: real file uploads (type/size validated, stored on disk, served through an
  authorization-checked route — not public static files), albums, and family dashboard previews.
- **Events & timeline**: create typed events (birth, wedding, gathering, etc.), link family members,
  and view them on a chronological timeline grouped by year.
- **Invitations & permissions**: invite by email + role; accept via a token link; owners/admins can
  change any member's role from the Permissions page.
- **Dashboard**: member/generation/event counts, upcoming birthdays, recent activity, quick actions.

## Testing performed

- `npx tsc --noEmit` — clean.
- `npm run build` — production build succeeds, all 18 routes compile.
- `scripts/smoke-test.ts` — exercises real DB writes across every entity (user, family, membership,
  members, relationships, event, album, media, invitation) and explicitly verifies tenant isolation
  (a second family cannot see the first family's members).
- `scripts/unit-test.ts` — verifies the permission rank table and the generation-layout algorithm
  used by the tree canvas.

Run either with `npx tsx scripts/smoke-test.ts` / `npx tsx scripts/unit-test.ts` (they clean up
after themselves).

## Deploying to Vercel (with Turso + Vercel Blob)

This app runs locally with a local SQLite file and local disk storage — zero setup. For Vercel
(which has no persistent disk), it automatically switches to two free hosted services when their
environment variables are present:

- **Turso** (hosted, SQLite-compatible database) — set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`
- **Vercel Blob** (file storage) — set `BLOB_READ_WRITE_TOKEN` (Vercel sets this automatically once
  you add the Blob storage integration from your project's Storage tab)

No code changes needed to deploy — `src/db/index.ts` and `src/lib/actions/media.ts` check for these
env vars and switch automatically. Steps:

1. Create a free Turso database at https://turso.tech, grab its URL and an auth token.
2. In your Vercel project settings → Environment Variables, add `TURSO_DATABASE_URL`,
   `TURSO_AUTH_TOKEN`, and `SESSION_SECRET` (a long random string).
3. In your Vercel project's **Storage** tab, add **Blob** storage — this sets
   `BLOB_READ_WRITE_TOKEN` for you automatically.
4. Run `npm run db:migrate` once **locally** with `TURSO_DATABASE_URL`/`TURSO_AUTH_TOKEN` set in
   your local `.env`, to apply the schema to your new Turso database.
5. Redeploy on Vercel.

Note: Vercel Blob files are uploaded with `access: "public"` (unguessable long URLs, but not
access-controlled the way local dev files are through `/api/media/...`). For stricter privacy in
production, Blob's private-access mode or a signed-URL approach would be the next step.

 (given this build environment had no external network access)

- **No hosted email** — reset/verification/invite links log to the console rather than sending mail.
  Swapping in a real provider (Resend, SMTP, etc.) means replacing the `console.log(...)` calls in
  `src/lib/actions/auth.ts` and `src/lib/actions/family.ts`.
- **SQLite, not Postgres** — trivial to swap: point `drizzle.config.ts` and `src/db/index.ts` at a
  Postgres driver (`drizzle-orm/node-postgres` or `drizzle-orm/postgres-js`) and re-run `drizzle-kit generate`.
- **Local disk storage, not S3/Supabase Storage** — `src/lib/actions/media.ts` writes to
  `storage/media/<familyId>/`; swapping to S3 means changing the `writeFile` call to an SDK upload
  and storing the resulting URL/key instead of a local path.
- **Notifications table exists but has no UI/triggers wired up yet** — the schema and access pattern
  are in place; hooking it to invite/upload/event-create events is the natural next step.

## Project structure

```
src/
  db/            Drizzle schema, client, migration runner
  lib/
    actions/     Server actions (auth, family, members, media, events)
    auth.ts      Sessions, password hashing
    permissions.ts  Role-based authorization, enforced server-side
    tree.ts      Generation-layout algorithm for the tree canvas
    validation.ts   Zod schemas
  components/    Shared UI + feature components
  app/           Routes (App Router)
storage/media/   Uploaded files (git-ignored)
data/            SQLite database file (git-ignored)
scripts/         Smoke test + unit test scripts
```

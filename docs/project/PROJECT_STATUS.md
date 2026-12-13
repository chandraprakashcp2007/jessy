# Project status

Updated: 13 Dec 2026, end of pass 4.
Repository: https://github.com/chandraprakashcp2007/jessy, branch `feature/cinematic-experience` (pushed).
Production: **not deployed**. https://spized-india-six.vercel.app still serves an older build with no API (see `DEPLOYMENT_REPORT.md`).

## Run it locally

```bash
npm install          # first time only, from the repository root
npm run dev          # web http://localhost:3000, API http://localhost:4000
```

- Data is stored in `apps/api/.data/pglite` (embedded Postgres) and survives restarts. Set `DATABASE_URL` to use a real Postgres. For a clean start, point `DATA_DIR` at a new folder; do not delete one that holds data you want.
- Run **one** API per data folder. PGlite is single-process: on 13 Dec 2026 two API processes opened the same folder and damaged its write-ahead log, so it no longer starts (see "Local database incident" below). The API now takes a lock (`apps/api/.data/pglite.lock`) and a second process refuses to start with a clear message. A lock left by a crashed process is detected and replaced automatically.
- Do not run `next build` while `next dev` is running from the same folder: both use `apps/web/.next`, and the build replaces the dev server's files (the page then loads without CSS). Stop the dev server first, or build in a separate checkout.
- The intro looks for footage only when `NEXT_PUBLIC_INTRO_VIDEO=true` (see `docs/cinematic-assets.md`); otherwise it plays the real-time version with no extra requests.
- Development demo accounts: `vijay@sportsclub.in` / `customer123`, `admin@spized.in` / `admin123`. They are never created in production.
- To try checkout without a gateway, set `PAYMENTS_TEST_MODE=true` (development only). Orders are labelled test orders, and no money is charged.
- Useful URLs:
  - `/?intro=1` replays the intro.
  - `/design-studio`: open "Camera preview (2D)" under the viewport.
  - `/for-teams`, `/track-order`, `/admin`.

Tests: see `TEST_REPORT.md` (6 suites, all passing).

## Where things stand

Full detail: `FEATURE_COMPLETION_MATRIX.md`.

**Done and verified locally**
- Real-time 3D cinematic intro.
- 3D studio: views, detail close-ups, materials, logos, text, undo/redo, autosave.
- 2D camera preview with consent and no recording.
- Durable persistence for every API collection.
- Accounts with refresh rotation.
- Server-priced cart, coupons and orders, with status history.
- Public order tracking.
- Teams with size links.
- Organisations with membership checks.
- Real admin dashboard: orders, users and roles, inventory, teams, enquiries, subscribers.
- Contact, careers and newsletter forms that store submissions.
- Server-verified Razorpay code with webhook dedupe.
- Rate limiting.

**Safely disabled pending credentials**
- Payments: Pay is disabled with a clear message until Razorpay keys are set.
- AI brief reading, voice and email.

**Blocked**
- Production deployment: Vercel access, an API host and Postgres.
- Live payment test: Razorpay keys.
- Produced intro footage.
- Licensed garment models other than the one jersey GLB.

**Not built**
- Camera try-on levels 2–4.
- Cloth simulation (by decision).
- Invoices and GST.
- Email notifications.
- Automated roster-to-cart bulk ordering.
- Design review and production-job admin screens.

## Owner actions needed

1. Provision Postgres and an API host, then set `API_URL` on Vercel. Step by step: `DEPLOYMENT_REPORT.md`.
2. Give Vercel access (token), or link project `spized-india-six` to the GitHub repo with root `apps/web`.
3. Choose the production branch: merge `feature/cinematic-experience` into `main`, or deploy this branch.
4. Razorpay test keys, then live keys.
5. Footage and garment models (`docs/cinematic-assets.md`, `3D_ASSET_AUDIT.md`).

## Local database incident (13 Dec 2026)

- **What happened.** Two API processes ran at once against `apps/api/.data/pglite` (a background dev stack had kept running while a second one started). Both wrote to the write-ahead log. The control file now points its last checkpoint at 0/5E4940, but that spot holds an ordinary heap record, so PGlite stops at startup with `PANIC: could not locate a valid checkpoint record` (shown in Node as `RuntimeError: Aborted()`).
- **What is intact.** The table files are present; the most recent writes to them were at 15:27. The newest valid checkpoint still in the log is at 0/5DA128. Before the database was closed the API served 13 orders, 12 users, 3 teams, 9 enquiries and 3 newsletter subscribers. That count is saved in the backup folder as `baseline-before-restart.json`.
- **Backups.** These are outside the repository, in `C:\Users\Goddy\Downloads\spized-data-backups\`:
  - `hot-20261213-154025` and `cold-20261213-154157`, each 28,017,298 bytes.
  - The live folder has not been modified.
- **Recovery plan, not yet run.** The owner must approve running the official PostgreSQL 17 tools:
  1. On a *copy* of the cold backup, run `pg_resetwal -f`. This writes a new valid checkpoint and keeps the table files.
  2. Open the copy and compare its records with the baseline.
  3. If they match, swap the copy into place. Keep the backups.
  - Changes made after the last checkpoint and not yet written to the table files would be lost; the record count shows whether any were.

## If work resumes in a new session

Read this file, `DEPLOYMENT_REPORT.md` and `EXTERNAL_DEPENDENCIES.md`. All work is committed on `feature/cinematic-experience`; `git log` shows each milestone.

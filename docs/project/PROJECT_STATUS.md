# Project status

Updated: 13 Dec 2026, after the local database recovery.
Repository: https://github.com/chandraprakashcp2007/jessy, branch `feature/cinematic-experience` (pushed).
Production: **not deployed**. https://spized-india-six.vercel.app still serves an older build with no API (see `DEPLOYMENT_REPORT.md`).

## Run it locally

```bash
npm install          # first time only, from the repository root
npm run dev          # web http://localhost:3000, API http://localhost:4000
```

- Data is stored in `apps/api/.data/pglite` (embedded Postgres) and survives restarts. Set `DATABASE_URL` to use a real Postgres. For a clean start, point `DATA_DIR` at a new folder; do not delete one that holds data you want.
- Run **one** API per data folder. PGlite is single-process: on 13 Dec 2026 two API processes opened the same folder and damaged its write-ahead log (see "Local database incident" below; recovered with no data loss). The API now takes a lock (`apps/api/.data/pglite.lock`) and a second process refuses to start with a clear message. A lock left by a crashed process is detected and replaced automatically.
- Do not run a plain `next build` while `next dev` is running: both use `apps/web/.next`, and the build replaces the dev server's files (the page then loads without CSS). Build into another folder instead: `NEXT_DIST_DIR=.next-verify npx next build`, then `NEXT_DIST_DIR=.next-verify npx next start -p 3100`.
- The intro looks for footage only when `NEXT_PUBLIC_INTRO_VIDEO=true` (see `docs/cinematic-assets.md`); otherwise it plays the real-time version with no extra requests.
- Development demo accounts: `vijay@sportsclub.in` / `customer123`, `admin@spized.in` / `admin123`. They are never created in production.
- To try checkout without a gateway, set `PAYMENTS_TEST_MODE=true` (development only). Orders are labelled test orders, and no money is charged.
- Useful URLs:
  - `/?intro=1` replays the intro.
  - `/design-studio`: open "Camera preview (2D)" under the viewport.
  - `/for-teams`, `/track-order`, `/admin`.

Tests: see `TEST_REPORT.md` (6 API suites and the browser QA, all passing).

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

1. Provision Postgres (Supabase, Neon or Render) and deploy the API with the `render.yaml` Blueprint, then set `API_URL` on Vercel. Step by step: `DEPLOYMENT_REPORT.md`.
2. Give Vercel access (token), or link project `spized-india-six` to the GitHub repo with root `apps/web`.
3. Choose the production branch: merge `feature/cinematic-experience` into `main`, or deploy this branch.
4. Razorpay test keys, then live keys.
5. Footage and garment models (`docs/cinematic-assets.md`, `3D_ASSET_AUDIT.md`).

## Local database incident (13 Dec 2026): resolved, no data lost

**Cause.** Two API processes ran at once against `apps/api/.data/pglite` (a background dev stack had kept running while a second one started). Each one had its own idea of the write-ahead log (WAL). One of them shut down cleanly at 14:43 and wrote a checkpoint at 0/5E4940 to `pg_control`. The other kept writing until 15:41 and overwrote that part of the log with its own records. At startup PGlite then found a data record where `pg_control` said the checkpoint was: `PANIC: could not locate a valid checkpoint record`, which Node shows as `RuntimeError: Aborted()`.

**Diagnosis.** Done with the PostgreSQL 17.7 tools `pg_controldata` and `pg_waldump`, run on a copy.
- The log from the earlier clean-shutdown checkpoint at 0/5DA128 is one unbroken chain, with valid checksums and back-links, up to 0/6030C8.
- That chain holds 119 committed transactions, the last at 15:41:28. It is the history of the API process that was live, the same one whose record counts were saved as the baseline.
- The database is the 32-bit WebAssembly build ("float8 by reference"), so the 64-bit PostgreSQL server cannot open it. PGlite itself must replay the log.

**Recovery.** Every step ran on a copy.
1. The control file of the copy was re-pointed at the checkpoint record at 0/5DA128. The 88-byte checkpoint body was copied unchanged from that log record, after both checksums (`pg_control` CRC and the record's CRC) were verified, and the CRC was recomputed. Tool: `repoint.cjs`, kept with the recovery logs.
2. PGlite then ran normal crash recovery: `redo starts at 0/5DA1A0 … redo done at 0/6030C8`.
3. No record was edited or created by hand.
4. After the checks below passed, the recovered copy was installed as `apps/api/.data/pglite`, and the damaged folder was moved aside, not deleted.

**Verification of the recovered copy.**

| Collection | Saved baseline | Recovered |
|---|---|---|
| orders | 13 | 13 |
| users | 12 | 12 |
| teams | 3 | 3 |
| enquiries | 9 | 9 |
| newsletter subscribers | 3 | 3 |

- 63 documents in 14 collections.
- No duplicate keys.
- A table scan and an index scan return the same rows with the same content hash.
- Every order, design, profile and cart belongs to an existing user.
- Every team manager is an existing user; every member list and size link belongs to an existing team.
- Order numbers are unique, SPZ-2026-000001 to SPZ-2026-000013.
- All 12 users have password hashes.

**Through the running API on :4000.** Admin and customer sign-in work. The admin lists show the same counts. The customer sees their 11 orders and 1 team and gets 403 from the admin API. A controlled restart kept every count, and a refresh token issued before the restart was still accepted after it.

**What the data is.** All of it is development and QA data:
- the two demo accounts;
- `example.test` and `example.com` users;
- test-mode payments;
- QA teams.

None of it should be copied to production.

**Where everything is.** the `spized-data-backups` folder next to the project folder (outside the repository):
- `hot-20261213-154025` and `cold-20261213-154157`: untouched copies of the damaged database.
- `baseline-before-restart.json`: the saved counts.
- `recovery-20261213\`:
  - `work` (copy that was only inspected);
  - `replay` (the recovered database);
  - `live-before-restart` (snapshot before the restart test);
  - `logs\` (control data, WAL dump, re-point output, PGlite replay log, integrity and API checks).
- The damaged original is kept at `apps/api/.data/pglite.damaged-20261213` (git-ignored). It can be deleted once you are satisfied.

**Prevention.**
- The API now takes `apps/api/.data/pglite.lock` and a second process refuses to start.
- Production builds can use their own folder (`NEXT_DIST_DIR`).

## If work resumes in a new session

Read this file, `DEPLOYMENT_REPORT.md` and `EXTERNAL_DEPENDENCIES.md`. All work is committed on `feature/cinematic-experience`; `git log` shows each milestone.

# Project status

Updated: 13 Dec 2026, end of pass 4.
Repository: https://github.com/chandraprakashcp2007/jessy, branch `feature/cinematic-experience` (pushed).
Production: **not deployed**. https://spized-india-six.vercel.app still serves an older build with no API (see `DEPLOYMENT_REPORT.md`).

## Run it locally

```bash
npm install          # first time only, from the repository root
npm run dev          # web http://localhost:3000, API http://localhost:4000
```

- Data is stored in `apps/api/.data/pglite` (embedded Postgres) and survives restarts. Delete that folder for a clean start. Set `DATABASE_URL` to use a real Postgres.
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

## If work resumes in a new session

Read this file, `DEPLOYMENT_REPORT.md` and `EXTERNAL_DEPENDENCIES.md`. All work is committed on `feature/cinematic-experience`; `git log` shows each milestone.

# Project status

Updated: 13 Dec 2026, end of pass 1.
Branch: `feature/cinematic-experience`. Baseline: the first commit on `main`.

## Run it locally

```bash
# from the repository root
npm install          # first time only
npm run dev          # web on http://localhost:3000, API on http://localhost:4000
```

Demo accounts (local only): `vijay@sportsclub.in` / `customer123`, `admin@spized.in` /
`admin123`.

Useful URLs:
- `/?intro=1` replays the intro.
- `/design-studio` opens the studio.
- `/checkout` is the checkout (sign in first).

To try the checkout without a gateway, set `PAYMENTS_TEST_MODE=true` in `apps/api/.env`.
Orders are then labelled as test orders with no money charged.

Tests (with both servers running):

```bash
node apps/api/test/studio-e2e.mjs
node scripts/org-workflow-test.mjs
node scripts/api-smoke-test.mjs
cd apps/api && npx ts-node --transpile-only test/payments-signature.test.ts
npm run lint --workspace=apps/web
```

## Where things stand

See `FEATURE_COMPLETION_MATRIX.md` for every feature. In brief:
- **Done and tested:** studio camera and inspection, seams, autosave, intro, honest
  server-verified payments, security fixes.
- **Blocked:** deployment, persistence, live payments, footage and garment models. See
  "Decisions needed".
- **Next without blockers:** try-on level 1, removing fake UI, teams persistence and
  security. See `EXECUTION_PLAN.md`.

## Decisions needed from the owner

1. **API hosting and database.** Production currently has no API, so the live shop does not
   work. Choose a Node host and a Postgres provider.
2. **Vercel access.** No Vercel CLI or token on this machine. Nothing has been deployed.
   Production promotion needs your approval.
3. **Razorpay test keys** to verify payments end to end.
4. **Higgsfield or footage** for the film intro (spec in `docs/cinematic-assets.md`).
5. **Garment models** for cricket, basketball, polo and shorts.

## If work resumes in a new session

Read this file, then `EXECUTION_PLAN.md` pass 3. All work is committed on
`feature/cinematic-experience`. `git log` shows each milestone.

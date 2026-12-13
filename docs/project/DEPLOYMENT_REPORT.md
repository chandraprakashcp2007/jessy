# Deployment report

Date: 13 Dec 2026.

## Result

**Production deployment was not performed.** The live site has not changed. This branch is pushed to GitHub only.

| Item | Value |
|---|---|
| Repository | https://github.com/chandraprakashcp2007/jessy |
| Branch | `feature/cinematic-experience` (the repository's only branch and its default) |
| Pushed commit | see `git log -1 origin/feature/cinematic-experience`; feature commit `ce2da82`, followed by the docs and security commit |
| Remote history | Remote matched local before every push (no unrelated history); never force-pushed |
| Local `main` | Holds only the untouched baseline commit; not pushed, so no production branch exists on GitHub |

## Live site check (https://spized-india-six.vercel.app)

| Request | Result | Meaning |
|---|---|---|
| `/` | 200, `Age: 165757` s (about 46 hours) | Old cached build |
| `/design-studio` | 200 | Old build |
| `/api/proxy?path=/health` | **502** | No API reachable (`API_URL` unset or pointing at nothing) |
| `/models/football-jersey.glb` | **404** | Old build without the GLB |

## Why it was not deployed

1. **No Vercel access.** There is no Vercel CLI login on this machine (no auth file, no `VERCEL_TOKEN`) and the CLI is not installed. Nothing can be deployed to project `spized-india-six` from here.
2. **The Vercel project is not linked to this repository.** GitHub has no deployments or commit statuses for `jessy` after two pushes, so pushing does not trigger Vercel builds.
3. **No API host and no database.** The web app depends on the NestJS API through `API_URL`. Vercel serverless cannot run this API durably: its embedded database would be wiped on every cold start. A long-running host plus Postgres is required (`EXTERNAL_DEPENDENCIES.md`).

Deploying only the web app would replace one broken production (no API) with another. That breaks the brief's rule against exposing a broken production experience, so even with access the right order is API first, then web.

## Release checks passed locally

Typecheck (web, API), lint (0 errors), production builds (web 35 routes, API), and six test suites (`TEST_REPORT.md`).

## Next actions for the owner (in order)

1. **Database:** create a Postgres database (for example Neon free tier) and copy its connection string.
2. **API:** create a web service from this repo on Render, Railway or Fly:
   - root `apps/api`, build `npm install && npm run build`, start `npm run start:prod`;
   - env `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET` (32+ random characters each), `PROXY_SHARED_SECRET`, and optionally `COUPON_CODES` and Razorpay keys.
   - Check `https://<api>/health`: it should show `"persistence":{"backend":"postgres"}`.
3. **Admin account:** register through the site, then set its role to `SUPER_ADMIN` once in the database (`spized_documents`, collection `users`). Alternatively, start the API once with `SEED_DEMO_ACCOUNTS=true`, sign in as `admin@spized.in`, create your own admin, promote it, demote or remove the demo admin, and remove the variable. Do not leave demo accounts in production.
4. **Vercel:** in project `spized-india-six` → Settings:
   - connect Git to `chandraprakashcp2007/jessy`, branch `feature/cinematic-experience` (or merge to a `main` you choose as production);
   - set Root Directory `apps/web`;
   - set env `API_URL=https://<api>` and the same `PROXY_SHARED_SECRET`;
   - redeploy.
5. **Payments:** add Razorpay **test** keys to the API, run one test payment, add the webhook (direct to the API), and only then switch to live keys.
6. **Smoke test:** run `API_BASE=https://<api> node apps/api/test/permissions-e2e.mjs`. It creates test accounts, so run it against a staging database, or delete its `example.test` records afterwards. Then click through home, studio, sign-in, cart and checkout on the live domain.

Once access is granted (a Vercel token, or a linked project plus an API URL), the deployment and live verification can be completed from this repository.

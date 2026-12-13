# Test report

Run on 13 Dec 2026 on Windows 11 and Node 26 (the project targets Node 20 or later). The web (:3000) and API (:4000) dev servers were running, with the API on embedded PGlite storage. Every result below was actually run on commit `ce2da82` plus the doc and security commit that follows it.

## Static checks

| Check | Command | Result |
|---|---|---|
| Typecheck web | `npx tsc --noEmit -p apps/web` | Pass |
| Typecheck API | `npx tsc --noEmit -p apps/api` | Pass |
| Lint web | `npm run lint --workspace=apps/web` | 0 errors; warnings only (`<img>` vs `next/image`, 2 hook deps, all pre-existing) |
| Production build web | `npx next build` (apps/web) | Pass, 35 routes. `/` 130 kB, `/design-studio` 331 kB, `/admin` 140 kB first load |
| Production build API | `npx nest build` (apps/api) | Pass |

## Automated suites

| Suite | What it covers | Result |
|---|---|---|
| `apps/api/test/studio-e2e.mjs` | Asset validation, design CRUD and ownership, server cart pricing, design kept on order, no self-confirm, forged signature | **23/23** |
| `apps/api/test/payments-signature.test.ts` | Checkout HMAC, webhook raw-body HMAC, unavailable mode, test mode refused in production | **12/12** |
| `apps/api/test/permissions-e2e.mjs` (new) | Customer, team owner, team member, outsider and admin: team, organisation and order IDOR; field whitelists; refresh rotation and logout; size links; tracking; admin API role checks; inventory; contact and newsletter; rate limiting | **59/59** |
| `apps/api/test/persistence-restart.mjs` (new) | Production mode on a fresh database: no demo data; writes account, cart, design, team, player, enquiry and order; **hard-kills the API**, restarts, verifies all of it, plus refresh token, tracking and order numbering | **20/20** |
| `scripts/org-workflow-test.mjs` | Organisations, quotations, POs, admin review (now with magic-byte upload check) | **25/25** |
| `scripts/api-smoke-test.mjs` | Register, login, designs, cart, orders | 14 passed, 0 failed |

Run them (API on :4000; build the API first for the restart test):

```bash
node apps/api/test/studio-e2e.mjs
node apps/api/test/permissions-e2e.mjs
(cd apps/api && npm run build && node test/persistence-restart.mjs)
(cd apps/api && npx ts-node --transpile-only test/payments-signature.test.ts)
node scripts/org-workflow-test.mjs
node scripts/api-smoke-test.mjs
```

## Browser tests (Chrome through playwright-core)

Screenshots: `docs/project/qa/`.

| Journey | Result |
|---|---|
| Contact form submits; the enquiry appears in Admin → Enquiries | Pass |
| Newsletter subscribe (home footer) | Pass |
| `/track-order?order=&email=` shows the order; a wrong email shows "No order found" | Pass |
| Teams: create team, add player, issue size link, reload (persisted) | Pass |
| `/collect-sizes/[token]` on a 390 px mobile viewport: team shown, taken number flagged, submit | Pass |
| Admin overview from stored data, enquiries, orders table | Pass |
| A customer opening `/admin` sees no admin data | Pass |
| Camera preview with Chrome's fake camera: consent screen, live video (1280×720), pose model loaded ("step back" — no person in the fake feed), Stop releases the camera | Pass |
| Camera denied (`--deny-permission-prompts`): clear message plus Try again | Pass |
| Pose model blocked (offline CDN): "Body tracking unavailable — centred overlay"; garment overlay drawn (15% coverage) | Pass |
| Earlier passes: studio views and details, autosave, intro, checkout with no gateway, mobile overflow | Pass (see the pass 1–3 entries in `VISUAL_QA.md`) |
| No page errors in any of the above | Pass |

## Not tested

- Real Razorpay payments (no keys), test or live.
- The Postgres backend against a real server (none available here). PGlite runs the same SQL.
- Camera tracking with a real person (no physical camera in this environment).
- Anything on production: nothing from this branch is deployed (`DEPLOYMENT_REPORT.md`).
- No CI is configured; these are scripts run by hand.

# Execution plan

Ordered by value to a real customer, with integrity first. A visually impressive site that
cannot take an order, or fakes one, is worse than a plain one that works.

## Pass 1 — done (13 Dec 2026)

1. Audit; local repository; baseline commit.
2. Payment integrity and the core security fixes (`SECURITY_REPORT.md` #1–10).
3. Studio camera system: eased moves, 7 detail views, pan, keyboard; clean GLB seams;
   autosave.
4. Cinematic intro (real-time 3D) with skip, replay, reduced motion and a video slot.
5. Lint setup; mobile fixes; documentation.

## Pass 2 — needs decisions from the owner (see `PROJECT_STATUS.md`)

| Item | Blocked on |
|---|---|
| Deploy the API somewhere persistent, set `API_URL` on Vercel | Host choice (Railway, Render, Fly or a VPS) and Postgres |
| Wire Prisma for users, carts, orders, designs and teams (schema exists) | Postgres `DATABASE_URL` |
| Razorpay live or test verification | Razorpay test keys |
| Produced intro footage | Higgsfield access or a shoot |
| Per-sport garment GLBs | Purchased or commissioned models |
| Vercel preview and production deploy | Vercel access (CLI login or token) and approval for production |

## Pass 3 — can proceed without decisions

1. **Camera try-on, level 1.** MediaPipe Pose Landmarker (WASM, loaded on demand), a 2D
   jersey overlay from the shoulder and hip landmarks, explicit consent screen, a stop
   button, tracks stopped on unmount, no frames uploaded, a manual-view fallback.
2. **Remove fake UI.**
   - `/track-order` should use the real order endpoint.
   - Contact, careers and newsletter should send to an API route, or say "email us".
   - Drop the invented inch size chart.
   - Admin: show real data or say there isn't any.
3. **Teams.** Persist teams through the API; build a real size-collection link page; add
   ownership checks (security).
4. **Organisations.** Membership checks; whitelist the fields `PUT` may change.
5. **Homepage sport worlds.** Per-sport sections using existing photography, with the live
   studio embedded as the studio reveal.
6. **Shop filter bug.** Make filters combine (AND) instead of applying only the first.
7. **Performance pass.** Run on physical devices; add a quality tier; compress GLBs with
   KTX2 and Draco as models are added.
8. **CI.** Run typecheck, lint, build, e2e and unit tests on every push.

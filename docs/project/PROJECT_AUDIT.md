# Project audit — Spized India

Audit date: 13 Dec 2026. Source: the local copy at `Downloads/spized-india-source (1) (1)`.
Live site: https://spized-india-six.vercel.app.

## Source and repository

- Monorepo (npm workspaces): `apps/web` (Next.js 14.2, React 18), `apps/api` (NestJS 10),
  `packages/shared`, `database/` (Prisma schema and seed).
- The `.git` file pointed to a git worktree (`/workspace/repo.git/worktrees/…`) that does
  not exist on this machine. There was no usable history and no remote. The pointer is kept
  as `.git-original-worktree-pointer`. A fresh local repository was created with the source
  as received as commit 1 (`Baseline: source as received`). All work is on branch
  `feature/cinematic-experience`.
- `vercel.json` builds only `apps/web`.

## What production is actually running (verified with HTTP requests)

| Check | Result |
|---|---|
| `GET /` and `/design-studio` | 200 |
| `GET /api/proxy?path=/health` | **502 `Proxy error: fetch failed`** |
| `GET /api/proxy?path=/products` | **502** |
| `GET /models/football-jersey.glb` | **404** |

Conclusions:

1. **No backend is deployed or reachable.** Every shop, cart, account, order, design-save,
   AI and organisation request fails in production.
2. **Production runs an older build than this source.** The 502 message text is not in
   the current proxy code, and the GLB model in this source is not served.

## Most important findings

1. **Payment integrity (fixed in this pass).** Checkout confirmed payment with a client-made
   id `pi_demo_…` and showed "Payment successful" without charging anything.
   - `POST /orders/:id/payment/confirm` marked any order paid for any signed-in user.
   - Signature verification returned `true` when no keys were configured.
   - Orders trusted prices sent by the browser.
   - See `SECURITY_REPORT.md`.
2. **Persistence.** The API stores almost everything in process memory (users, carts,
   orders, designs, teams). Organisations use a JSON file. Prisma has a full schema but is
   not used at runtime. Data is lost on restart, and the API cannot run on Vercel
   serverless as it stands.
3. **The 3D studio is substantial and real:**
   - React Three Fiber, a licensed CC BY 4.0 GLB jersey, and procedural garments.
   - Generated normal, roughness and AO maps per fabric.
   - Surface-projected prints, undo/redo, share links and save.

   Its weak points were instant camera cuts, no detail views, saw-tooth seams on the GLB,
   and no autosave. All four are fixed in this pass.
4. **Fake or placeholder features (still open):**
   - `/track-order` uses example data.
   - The contact, careers and newsletter forms show "sent" without sending.
   - Most of `/admin` is hard-coded figures.
   - `/for-teams` keeps teams in React state only; its share link points to a page that
     does not exist.
   - The product page has a hard-coded inch size chart that contradicts the cm chart.
5. **No cinematic intro or video assets existed.** The animation system was CSS keyframes
   plus an IntersectionObserver reveal. No animation library is installed.

Detailed classification: `FEATURE_COMPLETION_MATRIX.md`. Architecture:
`EXISTING_ARCHITECTURE.md`. 3D: `3D_ASSET_AUDIT.md`. Motion: `CURRENT_ANIMATION_AUDIT.md`.

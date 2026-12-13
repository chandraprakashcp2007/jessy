# Feature completion matrix

**Status key**

| Status | Meaning |
|---|---|
| COMPLETE | Implemented and verified |
| PARTIAL | Works but incomplete |
| BROKEN | Exists but wrong |
| MISSING | Not built |
| BLOCKED | Needs a credential, asset or decision |

**Columns**

- **Local**: verified on this machine with the API running (commit `ce2da82`).
- **Prod today**: https://spized-india-six.vercel.app. It serves an **older build**: no reachable API (`/api/proxy` returns 502) and the GLB returns 404. Nothing from this branch is deployed; see `DEPLOYMENT_REPORT.md`.

Last updated: 13 Dec 2026, end of pass 4.

## Experience and 3D

| Feature | Local | Prod today | Evidence / note |
|---|---|---|---|
| Cinematic intro | COMPLETE (real-time 3D) | MISSING | `components/intro/*`. Plays once; Skip, Escape and Replay work; reduced motion and no WebGL skip it. Browser-tested. |
| Produced film footage (Higgsfield) | BLOCKED | BLOCKED | No Higgsfield access. A video slot is wired (`lib/intro.ts`). |
| Homepage sections | PARTIAL | PARTIAL | Editorial homepage. Per-sport "worlds" not built. |
| 3D studio render (GLB plus procedural) | COMPLETE | PARTIAL (old build) | One licensed GLB (football/cricket jersey). Other garments use parametric geometry, labelled "Parametric garment geometry" in the studio. |
| Front, back, left, right, 360°, detail close-ups | COMPLETE | — | Eased camera; Inspect menu |
| Zoom, pan, reset, fullscreen, keyboard | COMPLETE | — | |
| Fabric, colours, patterns, logos, names, numbers | COMPLETE | — | |
| Undo, redo, browser autosave | COMPLETE | — | |
| Save design to account | **COMPLETE (persistent)** | BROKEN | Survives API restart (restart test) |
| Realistic per-sport garment models (basketball, polo, shorts, training) | BLOCKED | BLOCKED | Need licensed or authored GLBs. Procedural shapes are not presented as production models. |
| Cloth simulation | MISSING (by decision) | — | Not advertised |
| Camera try-on, level 1 | **COMPLETE (2D overlay)** | MISSING | `studio/CameraTryOn.tsx`. Consent first; MediaPipe Pose in the browser; no recording or upload; stop releases the camera. Labelled "2D overlay — not a 3D fit or size check". Verified with Chrome's fake camera (overlay drawn, camera released, denial message, model-offline fallback). Not tested with a real person in front of a real camera. |
| Camera try-on, levels 2–4 | MISSING | — | Not built |
| AI designer | PARTIAL | BLOCKED | Local kit renderer works. Status now says "no AI model connected" unless a provider key is configured. |
| Voice assistant | BLOCKED | BLOCKED | Needs STT/TTS keys |

## Commerce

| Feature | Local | Prod today | Note |
|---|---|---|---|
| Catalogue, search, sort | COMPLETE (9 products, defined in code) | BROKEN | |
| Filters | **COMPLETE** | BROKEN | Filters now combine (AND) |
| Stock status and visibility | **COMPLETE** | MISSING | Admin sets stock and visibility (stored); hidden or out-of-stock products are refused by the cart |
| Product size info | **COMPLETE** | BROKEN | Uses the product's own cm chart; no invented fallback |
| Cart | COMPLETE (persistent) | BROKEN | |
| Coupons | COMPLETE (server-side, `COUPON_CODES`) | BROKEN | |
| Order creation (server prices) | COMPLETE (persistent) | BROKEN | |
| Payment | COMPLETE (code), **BLOCKED (keys)** | BROKEN | Razorpay Checkout, HMAC verify, signed webhook with event dedupe. Without keys, checkout shows a disabled Pay button. Never simulates success in production. |
| Order status history | **COMPLETE** | — | Each change records who, when and an optional note |
| Order history and detail | COMPLETE | BROKEN | `/orders` now shows load errors |
| Order tracking (`/track-order`) | **COMPLETE** | BROKEN | Order number + checkout email; progress only, no address |
| Invoices / GST | MISSING | MISSING | Needs approved GST rules |
| Email notifications | BLOCKED | BLOCKED | No mail provider configured |

## Teams and organisations

| Feature | Local | Prod today | Note |
|---|---|---|---|
| Teams API | **COMPLETE** | BROKEN | Manager / member / staff checks; field whitelists; persistent |
| `/for-teams` page | **COMPLETE** | BROKEN | Create team, add/edit/remove players, CSV import/export, size link |
| Size-collection link `/collect-sizes/[token]` | **COMPLETE** | MISSING | 24-byte random token, 14-day expiry, new link revokes the old one, rate limited, `noindex` |
| Organisations, quotations, POs | **COMPLETE** | BROKEN | Membership checks, update whitelist, documents stored in the database |
| Bulk order from a team roster | PARTIAL | — | "Design kit" opens the studio; roster-to-cart quantities are not automated |

## Admin

| Feature | Local | Prod today | Note |
|---|---|---|---|
| Overview | **COMPLETE** | BROKEN | Computed from stored orders, users, enquiries; warns when test-mode orders are counted |
| Orders (search, status change, history) | **COMPLETE** | BROKEN | |
| Users and roles | **COMPLETE** | BROKEN | SUPER_ADMIN only; a role change signs the user out |
| Products / inventory | **COMPLETE** | BROKEN | Stock and visibility; catalogue content is still in code |
| Teams, enquiries, subscribers (CSV export) | **COMPLETE** | BROKEN | |
| Settings | COMPLETE (read-only status) | — | Hard-coded editable GST/shipping fields removed |
| Design review, production jobs, reports | MISSING | — | Removed from the menu; no backend |

## Platform

| Feature | Status | Note |
|---|---|---|
| Persistence | **COMPLETE** | Postgres via `DATABASE_URL`, else embedded PGlite under `DATA_DIR`. Restart test 20/20. Single-instance lock for PGlite (second process refused). Local database recovered with no loss after a two-process incident (`PROJECT_STATUS.md`). Postgres path not run here (no server available). |
| Production data hygiene | **COMPLETE** | No demo accounts, orders, carts, designs or organisations when `NODE_ENV=production` (tested) |
| Contact, careers, newsletter forms | **COMPLETE** | Stored; rate limited; honeypot |
| Auth: refresh rotation, logout revoke | **COMPLETE** | Tested |
| Rate limiting (public endpoints) | COMPLETE | In-process, per client |
| API deployment | **BLOCKED** | No API host or database provisioned. `render.yaml` Blueprint ready |
| Web deployment of this branch | **BLOCKED** | No Vercel access; project not linked to the GitHub repo |
| Multilingual UI | COMPLETE | |
| Lint, types, builds | COMPLETE | 0 lint errors |
| Automated tests | COMPLETE (scripts) | 6 suites; no CI configured |

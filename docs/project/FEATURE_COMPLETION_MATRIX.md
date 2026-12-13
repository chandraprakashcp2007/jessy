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

- **Local**: with the API running on this machine.
- **Prod today**: https://spized-india-six.vercel.app, which has no reachable API.

Last updated: 13 Dec 2026, end of pass 1.

## Experience and 3D

| Feature | Local | Prod today | Evidence / note |
|---|---|---|---|
| Cinematic intro | **COMPLETE (real-time 3D)** | MISSING (not deployed) | `components/intro/*`. Plays once; Skip, Escape and Replay work; reduced motion and no WebGL skip it. Browser-tested. |
| Produced film footage (Higgsfield) | BLOCKED | BLOCKED | No Higgsfield access in this environment. A video slot is wired (`lib/intro.ts`). |
| Homepage sections | PARTIAL | PARTIAL | Existing editorial homepage. Primary CTA is now "Design your jersey". Per-sport "worlds" not built. |
| 3D studio render (GLB plus procedural) | COMPLETE | PARTIAL (old build; GLB 404) | |
| Front, back, left, right, 360° | COMPLETE | — | Now eased transitions |
| Detail views (collar, shoulders, sleeves, seam, hem) | **COMPLETE** | — | Inspect menu; screenshots in `VISUAL_QA.md` |
| Zoom, pan, reset, fullscreen, keyboard | **COMPLETE** | — | Pan bounded to the garment |
| Fabric changes the material | COMPLETE | — | Generated normal, roughness and AO per weave |
| Colours (8 slots), patterns (13), gradient | COMPLETE | — | |
| Logos: upload, placement, scale, rotation | COMPLETE | BROKEN (upload needs API) | Server validates magic bytes |
| Names, numbers, text | COMPLETE | — | |
| Undo and redo | COMPLETE | — | 60-step history |
| Autosave and restore (browser) | **COMPLETE** | — | Browser-tested |
| Save to account | COMPLETE (in-memory API) | BROKEN | |
| Share link | COMPLETE | COMPLETE | Config is encoded in the URL; the server `isPublic` flag is unused |
| Export preview (PNG/JPEG capture) | PARTIAL | PARTIAL | Client canvas capture works; server `/design-studio/export` returns placeholder URLs |
| Realistic per-sport garment models | BLOCKED | BLOCKED | Only 1 licensed GLB |
| Cloth simulation | MISSING (by decision) | — | Not advertised |
| Camera try-on (MediaPipe) | MISSING | MISSING | Next pass; Level 1 only |
| AI designer | PARTIAL | BLOCKED | Local kit renderer plus rules fallback (labelled); needs a provider key for language understanding. `ai.service status()` claims `live: true` — misleading. |
| Voice assistant | BLOCKED | BLOCKED | Needs STT/TTS keys; canned replies are labelled on the page but not in the widget |

## Commerce

| Feature | Local | Prod today | Note |
|---|---|---|---|
| Catalogue, search, sort | COMPLETE (9 static products) | BROKEN | |
| Filters | BROKEN | BROKEN | Only the first active filter applies (`ShopPage.tsx:157-181`) |
| Variants, stock | MISSING | MISSING | Variants endpoint returns `[]`; stock is static `IN_STOCK` |
| Product detail size chart | BROKEN | BROKEN | Hard-coded inch chart contradicts the cm chart |
| Cart | COMPLETE | BROKEN | Minus button bug fixed in this pass |
| Coupons | **COMPLETE (server-side)** | BROKEN | Was client-only; now the server applies it to cart and order |
| Order creation (server prices) | **COMPLETE** | BROKEN | Was trusting browser prices |
| Payment | **COMPLETE (code), BLOCKED (keys)** | BROKEN | Razorpay Checkout plus HMAC verify plus webhook. No live keys to test end to end. |
| Order confirmation | COMPLETE | — | Shows test vs verified |
| Order history and detail | COMPLETE | BROKEN | `/orders` hides errors as "no orders" |
| Order tracking (`/track-order`) | BROKEN (fake data) | BROKEN | Example tracking numbers only |
| Custom design kept through to the order | COMPLETE | — | e2e-tested |

## Teams and organisations

| Feature | Local | Prod today | Note |
|---|---|---|---|
| Teams API (players, numbers) | PARTIAL | BROKEN | No ownership checks (IDOR) |
| `/for-teams` page | BROKEN | BROKEN | React state only; `/collect-sizes` does not exist |
| Size-collection link | MISSING | MISSING | Token is never stored |
| Organisations, quotations, POs | COMPLETE (file store) | BROKEN | No membership checks on some routes |
| Invoices | MISSING | MISSING | |
| Admin dashboard | BROKEN (mostly hard-coded) | BROKEN | Organisations tab and AI providers are real |

## Platform

| Feature | Status | Note |
|---|---|---|
| Persistence | BROKEN | In-memory API; Prisma unused |
| API deployment | MISSING | Needs a host decision |
| Contact, careers, newsletter forms | BROKEN (fake success) | |
| Multilingual UI (6 languages) | COMPLETE | |
| Lint | **COMPLETE** | Config added; 0 errors |
| Automated tests | PARTIAL | e2e scripts plus a payment unit test; no CI |

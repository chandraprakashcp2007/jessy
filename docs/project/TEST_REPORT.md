# Test report

Run on 13 Dec 2026 on Windows 11, Node 26.13 (the project targets Node 20 or later), with
local web (:3000) and API (:4000) dev servers. All results below were actually run.

## Static checks

| Check | Command | Result |
|---|---|---|
| Typecheck web | `npx tsc --noEmit -p apps/web` | Pass |
| Typecheck API | `npx tsc --noEmit -p apps/api` | Pass |
| Lint web | `npm run lint --workspace=apps/web` | 0 errors; warnings are pre-existing (`<img>` vs `next/image`, 2 hook deps) |
| Production build web | `npm run build --workspace=apps/web` | Pass. 34 routes; `/` 130 kB first load; `/design-studio` 327 kB |
| Production build API | `npx nest build` (apps/api) | Pass |

## Automated tests

| Suite | Result |
|---|---|
| `apps/api/test/studio-e2e.mjs` | **23/23**. 4 checks added: server-priced orders, design line kept, customer cannot self-confirm (403), forged signature leaves the order PENDING. One existing check assumed the design line was `items[0]`; updated, because orders now come from the server cart. |
| `apps/api/test/payments-signature.test.ts` (new) | **12/12**: valid, tampered and empty signatures; webhook raw body; unavailable mode; test mode refused in production |
| `scripts/org-workflow-test.mjs` | **25/25** |
| `scripts/api-smoke-test.mjs` | All pass (register, login, cart, designs, order) |

## Browser tests (Chrome through playwright-core, scripts in the session scratchpad)

| Journey | Result |
|---|---|
| Studio: load GLB, Back and Left views, 5 detail views, mid-transition frame | Pass; no console errors |
| Studio autosave: draft written, planted draft restored on reload, "Start fresh" | Pass |
| Checkout payment step with no gateway keys | Pass: warning shown, Pay disabled, no card fields |
| Intro: autoplay on first visit, not on second, Replay, Escape skip | Pass |
| Mobile 390 px: studio inspect, intro framing, horizontal overflow | Pass (0 px overflow) |

## Not tested (no means to)

- Live Razorpay payment end to end (no keys). Razorpay test-mode keys would allow it.
- Real devices, Safari and Firefox.
- Frame rate and memory profiling. Headless Chrome with ANGLE is not representative; see
  `PERFORMANCE_REPORT.md`.

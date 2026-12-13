# Visual QA log

Screenshots are in `docs/project/qa/`. Captured from the local dev build in Chrome
(1440×900 desktop; 390×844 at 2× for mobile).

## 3D studio

| Finding | Before | After | Status |
|---|---|---|---|
| Saw-tooth edges where the sleeves meet the body | `before-garment-seams.png` | `after-garment-seams.png` | Fixed (exact clipping at the seam plane) |
| Stepped pattern edge along the shoulders in close-up | `before-collar-closeup.png` | `after-collar-closeup.png` | Fixed (edge and facing fade) |
| Close-ups framed too tight | `before-collar-closeup.png` | `after-collar-closeup.png`, `after-side-seam.png` | Fixed (distance retuned) |
| View buttons cut instantly | — | `camera-mid-transition.png` (frame caught mid-move) | Fixed (eased arc) |
| Active view chip stayed lit during a close-up | — | `after-collar-closeup.png` | Fixed |
| Assistant button covered the toolbar on phones | — | `mobile-studio-inspect.png` | Improved. Lifted on `/design-studio`. It can still touch the right edge of the open Inspect menu, depending on scroll position. |
| Autosave restore | — | `autosave-restored.png` | Works |

## Intro

| Finding | Evidence | Status |
|---|---|---|
| Film ran in slow motion: the frame step was clamped to 1/20 s, so it slowed under dev-mode frame rates | timing in pass 1 | Fixed (real elapsed time) |
| Title collided with the back number | `intro-title-v1-collision.png` | Fixed (exposure dip to silhouette, scrim) |
| Jersey cropped on portrait phones | — | Fixed (`mobile-intro.png`) |
| Tunnel reads as CG: flat boxes | `intro-tunnel.png` | Improved (light pools, concrete mottling, floodlight spill, vignette, grain). **Still the weakest shot.** Real footage through the video slot is the proper fix. |
| Fabric macro and orbit | `intro-fabric-macro.png` | Good: knit relief and trim sheen read as cloth |
| Hand-off to the homepage | `intro-dissolve-to-home.png` | Cross-dissolve works |

## Checkout

| Finding | Evidence | Status |
|---|---|---|
| Fake "Payment successful" and an on-site card form | — | Replaced |
| No gateway configured: clear warning, Pay disabled | `checkout-no-gateway.png` | Works |

## Not yet reviewed

- Shop, product detail, account, admin, for-teams and for-organisations pages on mobile.
- Tablet breakpoints.
- Safari and Firefox.

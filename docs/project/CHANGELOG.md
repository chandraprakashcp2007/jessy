# Changelog

## Pass 1 — 13 Dec 2026 (branch `feature/cinematic-experience`)

### Added
- Cinematic brand intro: a real-time 3D film.
  - Tunnel, then a cut to black, then a fabric macro, then the jersey orbit, then the
    title card.
  - Plays once per browser. Skip, Escape and "Replay intro" all work.
  - Skipped when the visitor prefers reduced motion or has no WebGL.
  - A video slot plays produced footage when it exists.
- Studio inspection: collar, left and right shoulder, left and right sleeve, side seam and
  hem close-ups, with eased camera travel.
- Studio: bounded pan, and keyboard control (arrow keys, +, −, 0).
- Studio autosave to the browser, with "Welcome back" restore and "Start fresh".
- Razorpay Checkout integration with server-side signature verification and a webhook
  (`/payments/checkout`, `/payments/checkout/verify`, `/payments/webhook/razorpay`,
  `/payments/status`).
- Server-side coupons (`COUPON_CODES`), including `DELETE /cart/coupon`.
- ESLint config and `npm run lint` for apps/web.
- Tests: `payments-signature.test.ts`, plus 4 new e2e checks.
- Documentation in `docs/project/` and `docs/cinematic-assets.md`.

### Changed
- Studio view changes animate instead of cutting.
- Zoom moves along the current line of sight.
- Orders are priced from the server cart, never from the request.
- Checkout no longer collects card details; Razorpay's window does.
- The homepage primary CTA reads "Design your jersey".
- On `/design-studio` on phones, the assistant launcher sits higher.

### Fixed
- Saw-tooth seams where the GLB sleeves meet the body.
- Stepped pattern edges on the shoulders.
- The cart minus button deleted the whole line.
- Checkout showed "Payment successful" without any payment.
- Customers could mark their own orders paid.
- Signature checks passed when no keys were set.
- The coupon discount was shown but never applied.
- Lint errors: a false hook-rule hit and unescaped entities.

### Security
- The API refuses to start in production without strong JWT secrets.
- Demo accounts are not created in production.
- Fulfilment routes are staff only.

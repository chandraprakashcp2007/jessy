# Security report

## Fixed in this pass (verified by tests)

| # | Issue | Fix | Test |
|---|---|---|---|
| 1 | Any signed-in user could mark any order paid (`POST /orders/:id/payment/confirm`) | Staff only (SUPER_ADMIN, SALES_MANAGER) and recorded as `paymentMode: MANUAL`. Customer payments go through `/payments/checkout/verify`. | `studio-e2e`: "customer cannot self-confirm payment" (403) |
| 2 | Signature verification returned `true` with no keys | Returns false unless live keys exist. Razorpay HMAC over `order_id\|payment_id` with `timingSafeEqual`. | `payments-signature.test.ts` (12 checks) |
| 3 | Checkout showed "Payment successful" with a client-made `pi_demo_` id | Real Razorpay Checkout; the server verifies before marking paid. With no keys, payment is refused with a clear message. | Browser QA: Pay button disabled, warning shown |
| 4 | Checkout page collected card number and CVV in its own form | Removed. Razorpay's window collects payment details. | — |
| 5 | Webhook used `JSON.stringify(body)` (not the signed bytes), sat behind JWT, and ignored the webhook secret | `POST /payments/webhook/razorpay`: no JWT; HMAC over the raw body with `RAZORPAY_WEBHOOK_SECRET`; `rawBody: true` in `main.ts` | Unit test |
| 6 | Orders trusted `unitPrice` from the browser | Lines and discount are built from the server cart | e2e: "order prices come from the server cart" |
| 7 | Fulfilment routes (status, quality-check) open to customers; schedule and inventory had no owner check | Role guard; owner-or-staff checks | e2e (self-confirm 403) |
| 8 | Fallback JWT secrets `change-me-*` usable in production | API refuses to start in production without 32+ character secrets | Manual review |
| 9 | Demo admin `admin@spized.in` / `admin123` seeded in every environment | Not seeded in production unless `SEED_DEMO_ACCOUNTS=true` | Manual review |
| 10 | Coupon discount shown by the browser but never charged (or the reverse) | The server stores and applies coupons; codes come from `COUPON_CODES` | Typecheck plus e2e totals |

## Open (not fixed yet)

| Severity | Issue | Location |
|---|---|---|
| High | Teams: no ownership checks; any user can read or edit any team's players | `teams.controller.ts`, `teams.service.ts` |
| High | Organisations: `GET/PUT :id`, quotations and POs lack membership checks; `PUT` allows mass assignment (`verified`) | `organisations.service.ts:301` |
| Medium | Refresh tokens are never revoked or rotated; logout is a no-op | `auth.service.ts` |
| Medium | Request bodies are untyped inline objects, so the ValidationPipe does nothing outside auth | All controllers |
| Medium | PO upload checks the declared MIME type only, with no magic-byte check | `organisations.service.ts:482` |
| Medium | Tokens are stored in `localStorage` (XSS exposure) | `lib/session.ts` |
| Low | Swagger enabled by default | `main.ts` |
| Low | AI credential key falls back to a fixed dev string | `ai/provider.store.ts:30` |

Secrets: none found committed. `.env` is git-ignored; `.env.example` holds placeholders only.

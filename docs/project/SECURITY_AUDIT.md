# Security audit

Formerly `SECURITY_REPORT.md`. Last updated: 13 Dec 2026, after the local database recovery (branch `feature/cinematic-experience`).

## Fixed and verified

| # | Issue | Fix | Evidence |
|---|---|---|---|
| 1 | Any signed-in user could mark any order paid | Staff-only reconciliation (`SUPER_ADMIN`, `SALES_MANAGER`), recorded as `MANUAL`. Customers pay through `/payments/checkout/verify`. | `studio-e2e`: customer self-confirm returns 403 |
| 2 | Signature verification returned `true` with no keys | HMAC-SHA256 over `order_id\|payment_id`, `timingSafeEqual`; false without keys | `payments-signature.test.ts` 12/12 |
| 3 | Fake "Payment successful" screen | Success only after server verification; Pay disabled when no gateway | Browser QA |
| 4 | Checkout form collected card number and CVV | Removed; Razorpay's window collects payment details | — |
| 5 | Webhook checked the wrong bytes, was behind JWT, and ignored the secret | Raw-body HMAC with `RAZORPAY_WEBHOOK_SECRET`; no JWT | Unit test |
| 6 | Orders trusted browser prices | Lines and discount come from the server cart | e2e |
| 7 | Fulfilment routes open to customers | Role guard; owner-or-staff checks | e2e, permissions suite |
| 8 | Fallback JWT secrets usable in production | API refuses to start without 32+ character secrets | Restart test boots with generated secrets |
| 9 | Demo admin seeded everywhere | Not seeded in production unless `SEED_DEMO_ACCOUNTS=true` | Restart test: demo login refused in production |
| 10 | Client-only coupons | Server-applied, codes from `COUPON_CODES` | e2e totals |
| 11 | **Teams IDOR**: any user could read or edit any team | Manager / linked member / staff checks on every route; others get 404; field whitelist; `managerId` not client-settable | `permissions-e2e` (12 team checks) |
| 12 | **Organisations IDOR and mass assignment** (`verified` via PUT) | Membership checks on read, quotes and POs; owner/admin-only update with a whitelist | `permissions-e2e` (5 checks) |
| 13 | Refresh tokens never revoked or rotated | Single-use rotation (reuse rejected), logout revokes, role change revokes all; unique `jti`; cap of 10 sessions per user | `permissions-e2e` (3 checks) |
| 14 | Role taken from the token claim | JWT strategy uses the stored role, so demotions apply at once | Code review |
| 15 | Order detail leaked existence (200 with `success:false`) | 404 for missing and for others' orders | `permissions-e2e` |
| 16 | No rate limiting | Per-client fixed window on login, register, refresh, contact, newsletter, tracking and size links | `permissions-e2e`: contact flood refused (429) |
| 17 | Spoofable client IP for limits | `X-Forwarded-For` trusted only outside production; behind the proxy, the client IP is trusted only with `PROXY_SHARED_SECRET` | Code review |
| 18 | Webhook replays | Event ids stored durably; duplicates ignored; `markPaid` idempotent | Code review |
| 19 | Public tracking could enumerate orders | Needs order number **and** checkout email; same 404 for either mismatch; no address or phone returned; rate limited | `permissions-e2e` |
| 20 | PO upload trusted the declared MIME type | Magic-byte check for PDF, PNG and JPEG | `org-workflow` 25/25 |
| 21 | Swagger on by default | Off in production unless `SWAGGER_ENABLED=true` | Code review |
| 22 | Admin data was hard-coded | Admin API (`/admin/*`) with role checks per section; customers get 403, anonymous users 401 | `permissions-e2e` |
| 23 | Size links were random strings never stored | 24-byte tokens, stored, 14-day expiry, revocable, `noindex`; public page shows no other players' details | `permissions-e2e` (6 checks) |
| 24 | Fulfilment on unpaid orders | Status steps after PAID need `paymentStatus=CAPTURED` | `permissions-e2e` |

## Camera privacy

The camera starts only after an explicit consent screen. Frames are processed in memory in the browser, never recorded, stored or uploaded. Stopping or closing releases the camera, and the release was verified in a browser test. The pose model and WASM files are downloaded from jsDelivr and Google storage; no images are sent to them.

## Open

| Severity | Issue | Note |
|---|---|---|
| Medium | Tokens are stored in `localStorage` (XSS exposure) | Moving to httpOnly cookies needs a proxy-side session; planned |
| Medium | Most request bodies are validated by hand rather than by DTO classes | New endpoints validate every field; older ones (designs, cart) validate key fields |
| Medium | The rate limiter is in-process | Each API instance counts separately; use an edge or shared limiter for several instances |
| Low | The AI credential key falls back to a dev string outside production | In production `JWT_SECRET` (required) is used |
| Low | No CSP header | MediaPipe needs jsDelivr and storage.googleapis.com allowed if one is added |

## Secrets

None committed. Checked before each push: `.env*` is ignored (except `.env.example`, which holds placeholders); `.data/` (local database) is ignored; the diff was scanned for key patterns.

## Data handling during the database recovery (13 Dec 2026)

- **Recovery used copies only.** The damaged database was never edited in place: it was moved aside to `apps/api/.data/pglite.damaged-20261213`. Two untouched backups are kept outside the repository.
- **Nothing private reached the repository.**
  - `.data/` (live, recovered and damaged databases) is git-ignored.
  - The backups and recovery logs are outside the repository.
  - `render.yaml` holds no secret values: secrets are generated by Render (`generateValue`) or entered in its dashboard (`sync: false`).
- **The recovered data must not go to production.** It holds the development demo admin account (`admin@spized.in`, known password) and QA records. Production should start empty, and the first admin should be created as described in `DEPLOYMENT_REPORT.md`.
- **The new single-instance lock stops one process damaging another's database.** It writes only the owning process ID to `apps/api/.data/pglite.lock`.

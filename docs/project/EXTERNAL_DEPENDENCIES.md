# External dependencies

What the product needs from outside the code, whether it is available, and what happens without it. "Configured" means available in this development environment.

| Dependency | Needed for | Status | Without it | To enable |
|---|---|---|---|---|
| **API host** (Render, Railway, Fly.io, a VM; long-running Node 20+) | Every signed-in feature: accounts, cart, checkout, teams, admin, forms | **Missing** | Production `/api/proxy` returns 502; pages show errors | Render: New → Blueprint, using `render.yaml` in the repository root. Elsewhere: build `npm ci && npm run build --workspace=apps/api` and start `npm run start:prod --workspace=apps/api` from the repository root. Then set `API_URL` on the web project |
| **PostgreSQL** (Neon, Supabase, Render, RDS) | Durable data across instances and redeploys | **Missing** (code ready) | API uses embedded PGlite under `DATA_DIR`: fine for one instance with a persistent disk; **data is lost** on hosts with ephemeral disks | Set `DATABASE_URL=postgres://…?sslmode=require`. The table is created on start. Start with an empty database: the local one holds only demo and QA data. The Postgres code path has not yet been run against a real server; check `/health` shows `"backend":"postgres"` |
| **Vercel access** to project `spized-india-six` | Deploying the web app | **Missing**: no CLI login or token here; project not linked to `chandraprakashcp2007/jessy` (no GitHub deployments recorded) | Live site stays on the old build | Link the project to the repo (Settings → Git), root `apps/web`, or provide a Vercel token |
| **Razorpay keys** `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Taking payments | **Missing** | Checkout shows "Online payment is not configured" with Pay disabled; orders stay PENDING | Add test keys first (`rzp_test_…`) on the API host |
| `RAZORPAY_WEBHOOK_SECRET` | Payment confirmation when the browser closes before verify | Missing | Payments verified only through the checkout callback | Create a webhook in Razorpay pointing **directly at the API** (`https://<api>/payments/webhook/razorpay`), events `payment.captured` and `order.paid` |
| `JWT_SECRET`, `JWT_REFRESH_SECRET` (32+ chars each) | Auth in production | Must be set | API refuses to start in production | Generate random values on the API host |
| `PROXY_SHARED_SECRET` (16+ chars, same on web and API) | Per-visitor rate limits behind the web proxy | Optional | All visitors share one limit bucket (the proxy's IP) | Set on both projects |
| `CORS_ALLOWED_ORIGINS` | Only if browsers call the API directly | Optional | The proxy avoids CORS | — |
| `COUPON_CODES` (e.g. `TEAM10:10`) | Coupons | Optional | No coupons in production | Set on the API |
| Mail provider (SES, Resend, SMTP) | Order and enquiry emails | **Not integrated** | Enquiries are stored and shown in Admin only; no emails are sent | Needs code plus credentials |
| AI provider key (Admin → AI Providers) | Reading free-text design briefs | Missing | Local rule-based kit renderer; UI says "no AI model connected" | Add a key in the admin |
| Voice STT/TTS keys | Voice assistant | Missing | Voice features labelled unavailable | — |
| jsDelivr + storage.googleapis.com | MediaPipe pose model for the camera preview | Public CDNs | "Body tracking unavailable — centred overlay" fallback | Self-host the WASM and model under `/public` for independence |
| Higgsfield (or other) footage | Produced intro film | Missing | Real-time 3D intro plays instead | Drop `intro-1080p.mp4`, `intro-720p.mp4` and `intro-poster.jpg` into `apps/web/public/media/intro/` |
| Licensed per-sport GLB models | Realistic basketball, polo, shorts and training wear | Missing (1 licensed jersey GLB) | Parametric geometry, labelled in the studio | Commission or license models (see `3D_ASSET_AUDIT.md`) |

# Spized India — Getting Started

## Prerequisites

- **Node.js** 20+ (the project uses `engines.node >= 20`)
- **npm** 10+
- **PostgreSQL** 15+ (for the database)
- **Git** (for version control)

### Platform-specific notes

On Windows, use Git Bash for shell commands. Run `npm` from the repository root.

## Repository structure

```
spized-india/
├── apps/
│   ├── web/          # Next.js 14 frontend (App Router)
│   └── api/          # NestJS backend
├── packages/
│   └── shared/       # Shared types, constants, brand values
├── database/
│   ├── prisma/
│   │   └── schema.prisma   # Prisma schema
│   └── seeds/
│       └── seed.ts         # Database seed script
├── docs/
├── package.json              # Workspace root
├── .env.example              # Environment template
└── README.md
```

## Quick start (local development)

This starts the database, backend, and frontend. Payment, AI, voice, and 3D features work in demo mode until credentials are configured.

### 1. Install dependencies

```bash
npm install
```

### 2. Set up the database

Create a PostgreSQL database and set `DATABASE_URL` in `.env`:

```
DATABASE_URL="postgresql://spized:spized_password@localhost:5432/spized_india?schema=public"
```

Generate Prisma client and run migrations:

```bash
npx prisma generate --schema=database/prisma/schema.prisma
npx prisma migrate dev --schema=database/prisma/schema.prisma
```

If you do not have a running PostgreSQL instance yet, the backend will still start, but database-backed features will use in-memory stubs. The seed script also requires a database connection.

### 3. Run the backend

```bash
cd apps/api
npm run dev
```

The backend starts on `http://localhost:4000` by default.

Swagger/OpenAPI docs are available at:

```
http://localhost:4000/api/docs
```

### 4. Run the frontend

In another terminal:

```bash
cd apps/web
npm run dev
```

The frontend starts on `http://localhost:3000` by default.

### 5. Seed sample data

After the database is running:

```bash
npm run db:seed
```

This creates sample categories, products, users, a school organisation, a team, players, reviews, a design, and a sample order.

Sample accounts:

| Role            | Email                  |
| --------------- | ---------------------- |
| Super Admin     | admin@spized.in        |
| Customer        | vijay@sportsclub.in    |
| Organisation Admin | principal@deo-school.in |

**Passwords are not set in the seed.** Set real passwords in your migration/seed before using these accounts in any shared environment.

## Environment variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Then edit `.env` and set the values you need. The most important groups:

### Required for everything to run

- `DATABASE_URL`
- `JWT_SECRET`
- `JWT_REFRESH_SECRET`

### Optional but needed for production features

- S3-compatible storage: `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_S3_BUCKET`, `ASSET_PUBLIC_BASE_URL`
- Payments: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and/or Cashfree equivalents
- AI gateway: `AI_API_PROVIDER`, `AI_API_KEY`, `AI_API_BASE_URL` seed the first providers; `AI_CREDENTIAL_SECRET` encrypts stored keys (defaults to `JWT_SECRET`)
- Voice: `VOICE_STT_PROVIDER`, `VOICE_STT_API_KEY`, `VOICE_TTS_PROVIDER`, `VOICE_TTS_API_KEY`
- 3D assets: `THREED_ASSET_BASE_URL`

### Business rules (configure before production)

- `GST_RATE_PERCENT`
- `SHIPPING_FLAT_RATE_INR`
- `FREE_SHIPPING_THRESHOLD_INR`
- `RETURN_WINDOW_DAYS`
- `REFUND_POLICY_URL`

**Do not invent GST rates, shipping promises, or legal policies.** These must be approved and configured before production use.

## Feature status

### Working without extra credentials

- Product catalogue and search
- Product detail pages
- Shopping cart and checkout flow
- Order placement (demo)
- Team and organisation management
- Saved designs, wishlist, account dashboard
- Admin dashboards with role-based navigation
- Multilingual UI (6 Indian languages)
- Voice assistant UI with text fallback

### Demo mode until credentials are configured

- **3D design studio** — UI, state, undo/redo, save, export, and cart handoff work. The 3D viewport is a clearly labelled placeholder until real GLB garment models and a React Three Fiber scene are wired at `THREED_ASSET_BASE_URL`.
- **AI features** — jersey concepts and pattern swatches are drawn by the local kit engine (`apps/api/src/ai/kit-renderer.ts`) from the brief itself: the sport's garment cut, the brief's colours and pattern, and any team name, player name or number it mentions. It needs no provider, key or network, and images carry no watermark. The design assistant and prompt-to-design use a connected text provider; when none is configured they fall back to a deterministic rules engine and label the result as such. Add text providers and run a real connection test at **Admin → AI Providers** (`/admin/ai`).
- **Voice assistant** — microphone, language selector, text fallback, and conversation work. Live speech-to-text and text-to-speech require `VOICE_STT_API_KEY` and `VOICE_TTS_API_KEY` on the backend.
- **Payments** — checkout shows payment method selection and order confirmation in demo mode. Real UPI, card, and net banking require Razorpay or Cashfree credentials on the backend.
- **Storage** — file uploads and asset serving require S3-compatible credentials.

## API design

The backend uses REST with JWT authentication and role-based guards. Key modules:

- `auth` — register, login, refresh, logout, me
- `users` — profile, addresses, PIN-code validation
- `products` — catalogue, categories, product detail, variants
- `designs` — saved design CRUD
- `ai` — concepts, patterns, assistant, prompt-to-design, usage
- `ai/admin` — provider registry, connection tests, routing policy, usage and error logs (SUPER_ADMIN)
- `voice` — transcription, conversation, supported languages
- `teams` — team and player management, size collection links
- `organisations` — organisation registration, quotations, purchase orders
- `cart` — items, quantity updates, coupons, clear
- `orders` — place order, list, status updates, payment confirmation
- `payments` — payment intent, webhook verification, capture, refund
- `design-studio` — studio products, save, preview, export, default config

All payment, AI, and voice calls are proxied through the backend. API keys never reach the frontend.

## Development conventions

- TypeScript throughout
- Shared types and constants in `@spized/shared`
- Backend DTOs validated with `class-validator`
- Frontend forms validated with React Hook Form + Zod
- Reusable UI components in `apps/web/src/lib/ui`
- Brand colours and constants in `@spized/shared`

## Testing

Unit and integration tests for critical flows should be added as the project matures. The current scaffold includes:

- Database schema with relations, constraints, and enums
- Seed data covering catalogue, users, organisations, teams, players, reviews, and orders
- Backend modules with validation pipes and Swagger documentation
- Frontend forms with client-side validation and loading/error states

## Deployment

### Frontend

Deploy to Vercel or an equivalent platform. Set environment variables:

- `NEXT_PUBLIC_APP_URL`
- `API_URL`

### Backend

Deploy to a Node.js host that can reach PostgreSQL. Set all production environment variables, including secrets. Never commit `.env` or real credentials.

### Database

Use managed PostgreSQL. Run `prisma migrate deploy` in your deployment pipeline.

### Storage

Provision S3-compatible object storage and set the `AWS_*` variables plus `ASSET_PUBLIC_BASE_URL`.

### Payments

Configure Razorpay or Cashfree on the backend only. Set webhook secrets and verify signatures server-side before marking any order as paid.

## Important notes for production

1. **Payments** — An order is marked paid only after server-side payment verification, not after a frontend success message.
2. **GST and shipping** — Configure real rates and policies before production. Do not invent them.
3. **PIN-code validation** — The demo accepts well-formed 6-digit PIN codes. Integrate a real delivery availability service before production.
4. **3D models** — The design studio currently uses a placeholder viewport. Connect real GLB garment models and a React Three Fiber scene for full 3D customisation.
5. **AI and voice** — These are proxied through the backend. Set the provider credentials there; the frontend is already wired.
6. **Access control** — Menu visibility is not the only access restriction. The backend enforces role-based guards on every protected route.

## Remaining work

This scaffold delivers a complete end-to-end customer journey: browse, customise, design in 3D, use AI-assisted design, interact with the voice assistant, add to cart, checkout, and view account and admin dashboards. The main items that still need production wiring are:

- Real Prisma-backed CRUD for all entities
- S3 asset storage and CDN serving
- Payment gateway integration with verified webhooks
- AI image generation integration
- Voice STT/TTS integration
- Real GLB garment models and React Three Fiber scene
- Unit and integration tests
- Audit logging, rate limiting, and final security hardening tuned to your deployment

# Existing architecture

## Runtime topology

```
Browser ──► Next.js (apps/web, Vercel)
              └─ /api/proxy?path=…  ──►  NestJS API (apps/api, API_URL)  ──► in-memory Maps
                                                                         └─► .data/organisations.json
```

- The browser never calls the API origin directly. `src/app/api/proxy/route.ts` forwards
  GET, POST, PUT, PATCH and DELETE with the `Authorization` header. It reads `API_URL` at
  request time and returns the real upstream status: 503 when the API is unreachable, 504
  on timeout.
- Auth: the API issues JWT access tokens (15 min) and refresh tokens (7 days). The web app
  stores them in `localStorage` under `spized.session` (`src/lib/session.ts`). There are
  role guards (`RolesGuard`, roles from the Prisma `UserRole` enum).

## apps/web (Next.js 14 App Router)

| Area | Files |
|---|---|
| Layout, providers | `app/layout.tsx` (LocaleProvider, AuthProvider, AssistantWidget) |
| Pages | `app/**/page.tsx` are thin wrappers around `components/*Page.tsx` |
| API client | `lib/api-client.ts` (typed, auto-refresh on 401) |
| Design system | `lib/ui/index.tsx` (Button, Input, Card, Alert, Badge, …), `tailwind.config.ts`, `app/globals.css` |
| 3D studio | `components/DesignStudioPage.tsx`, `components/studio/*`, `lib/studio/*` |
| Intro (new) | `components/intro/*`, `lib/intro.ts` |
| Payments (new) | `lib/razorpay.ts` |
| i18n | `lib/locale-context.tsx`, `lib/locale-extra.ts` (en, hi, ta, te, ml, kn) |

Brand tokens:
- Colours: navy #101B2D, lime #C8F000, volt #CCFF00, ink #07080B.
- Fonts: Archivo (display) and Inter.

## apps/api (NestJS 10)

Modules: auth, users, products, designs, ai, voice, teams, organisations, cart, orders,
payments, design-studio.

| Module | Store |
|---|---|
| products | Static catalogue of 9 products |
| auth, users, cart, orders, designs, teams, ai | In-memory `Map`s, lost on restart |
| organisations | JSON file in `DATA_DIR` or `.data/` |

Prisma (`database/prisma/schema.prisma`, 42 models) is not imported by any API code.

Body limit: 6 MB JSON. Swagger at `/api/docs` unless `SWAGGER_ENABLED=false`. The global
`ValidationPipe` only affects class DTOs, which exist for auth only.

## Deployment

- Vercel project builds `apps/web` (`vercel.json`). There is no API deployment
  configuration in the repo.
- The API needs a long-running Node host. In-memory state and file writes rule out
  serverless until Prisma and Postgres are wired.

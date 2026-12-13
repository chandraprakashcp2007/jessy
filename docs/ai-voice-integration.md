# AI Design Assistant and Voice Assistant — Integration Guide

## Architecture

Both features are proxied through the backend. API keys live in environment variables and are never exposed to the frontend.

### AI gateway

The AI module is a centralized gateway: one registry of providers, one routing
rule set, and one set of credential/quota controls for every AI feature.

- Frontend: `apps/web/src/components/AIDesignPage.tsx`, `apps/web/src/lib/ai-services.ts`
- Admin UI: `apps/web/src/components/admin/AiProviderAdmin.tsx` at `/admin/ai`
- Backend: `apps/api/src/ai/*`
  - `provider.store.ts` — provider registry, AES-256-GCM encrypted keys, request log, quotas
  - `ai-gateway.service.ts` — routing, failover, connection tests, model discovery, stats
  - `ai-generation.service.ts` — image/text capability implementations
- Customer endpoints (JWT + rate limit):
  - `POST /ai/designs` — jersey concepts from a text prompt
  - `POST /ai/patterns`, `GET /ai/patterns` — pattern generation and library
  - `POST /ai/assistant` — colour/pattern advice and prompt improvement
  - `POST /ai/prompt-to-design` — structured, editable design properties
  - `GET /ai/usage`, `GET /ai/capabilities` — quota and available providers
- Admin endpoints (SUPER_ADMIN):
  - `GET/POST /ai/admin/providers`, `PUT/DELETE /ai/admin/providers/:id`
  - `POST /ai/admin/providers/:id/test` — real connection test (`GET /models`, or a real render for keyless image APIs)
  - `POST /ai/admin/providers/:id/enabled`, `/primary`, `GET /ai/admin/providers/:id/models`
  - `GET /ai/admin/overview`, `/requests`, `/errors`; `PATCH /ai/admin/settings`
  - `GET /ai/admin/patterns`, `DELETE /ai/admin/patterns/:id`

Environment variables (seed values only; the dashboard is authoritative at runtime):

- `AI_API_PROVIDER` — `pollinations` or `openai`; seeds a provider for the text features and connection tests
- `AI_API_KEY`, `AI_API_BASE_URL`
- `AI_CREDENTIAL_SECRET` — encryption key for stored provider keys (falls back to `JWT_SECRET`)
- `AI_DESIGN_MAX_VARIATIONS` — how many kit concepts one brief returns (1–4, default 3)
- `AI_DAILY_IMAGE_LIMIT`, `AI_DAILY_TEXT_LIMIT`, `AI_RATE_LIMIT_PER_MINUTE`, `AI_MAX_PROVIDER_ATTEMPTS`

Jersey and pattern artwork is rendered locally by `apps/api/src/ai/kit-renderer.ts`
and never calls a provider, so a brief always returns a costume image. Providers
are used for the text features and for connection tests; the table below lists
what the gateway supports.

| Provider | Text | Image | Credentials |
| --- | --- | --- | --- |
| Pollinations | — | Gateway only | None; free tier ~1 image / 45s per IP, `sana` model, watermarked |
| Pollinations with a free key | — | Gateway only | A key from enter.pollinations.ai switches the adapter to `gen.pollinations.ai` |
| Any OpenAI-compatible API | Yes, if it exposes `/chat/completions` | Gateway only | Bearer API key |
| Freebuff2API | Yes | Gateway only | Endpoint + key from your own deployment |

Failover rules: the gateway tries the primary provider for the capability, then
enabled backups by priority, up to `maxAttempts`. Errors are classified
(temporary / auth / config / quota) and logged. Paid providers are only used as
a fallback when an administrator enables **Allow paid failover**; the primary
provider may always be paid. Nothing retries indefinitely.

> `apps/api` keeps this registry in memory, like the rest of the current API
> (orders, designs, users). The matching PostgreSQL tables (`AiProvider`,
> `AiModel`, `AiApiCredential`, `AiUsageLog`, `AiRequestHistory`,
> `AiGeneratedDesign`, `AiGeneratedPattern`, `AiProviderSetting`) are in
> `database/prisma/schema.prisma` for a persistent deployment.

### Voice assistant

- Frontend: `apps/web/src/components/VoiceAssistantPage.tsx`
- Backend: `apps/api/src/voice/*`
- Endpoints:
  - `POST /voice/transcribe` — speech-to-text
  - `POST /voice/converse` — send a message, get a reply, optional TTS
  - `GET /voice/languages` — supported languages

Environment variables:

- `VOICE_STT_PROVIDER`
- `VOICE_STT_API_KEY`
- `VOICE_TTS_PROVIDER`
- `VOICE_TTS_API_KEY`
- `VOICE_SUPPORTED_LANGUAGES`
- `VOICE_FALLBACK_MODE`

## Behaviour without provider credentials

- Jersey and pattern artwork is always available: the API draws it locally from
  the brief, so no provider credentials, quota or network are involved and the
  output is deterministic for the same brief. It never substitutes sample images
  for a prompt; every concept is generated from that prompt's sport, colours,
  pattern, team name and number.
- The assistant and prompt-to-design use a connected text provider when one
  exists. Otherwise they use a deterministic rules engine and label the response
  `source: "rules"` in the API and "Local rules" in the UI.
- Voice uses a deterministic text response engine, with browser speech recognition and speech synthesis used when available.

Daily per-user quotas (images and text separately) and a per-minute burst limit
are enforced for every AI feature.

## Integration steps

### AI

1. Sign in as an administrator and open `/admin/ai`.
2. Add a text provider: name, adapter (OpenAI-compatible or Pollinations), endpoint, API key, model, capabilities, cost tier.
3. Run **Test** — a provider is only marked connected after a real round trip succeeds; changing the endpoint or key resets that status.
4. Set it as primary for text, or leave priority order to decide. Enable backups for failover.
5. Set daily per-user limits and whether paid failover is allowed, then save.
6. Test the customer flow: kit concepts and pattern swatches (local renderer), assistant reply and prompt-to-design (text provider or local rules), apply-to-studio.

### Voice

1. Choose a speech-to-text provider and set `VOICE_STT_PROVIDER` and `VOICE_STT_API_KEY`.
2. Choose a text-to-speech provider and set `VOICE_TTS_PROVIDER` and `VOICE_TTS_API_KEY`.
3. Set `VOICE_SUPPORTED_LANGUAGES` to the BCP-47 tags you want to support.
4. Test in multiple languages from the supported set.
5. Confirm the frontend falls back to text input when voice services are unavailable.
6. Never expose provider keys in frontend code or logs.

## Security notes

- The frontend never calls AI or voice providers directly.
- The backend proxies requests and keeps credentials server-side.
- Rate limiting, usage caps, and request validation should be tuned before production.
- Log sanitisation should strip request/response payloads that may contain user audio or prompts if you do not want them stored.

## Multilingual support

The platform supports:

- English
- Hindi
- Tamil
- Telugu
- Malayalam
- Kannada

Language preference is stored in the customer profile and used by the voice assistant's language parameter and the frontend's language selector. Product and UI translations are partial in this scaffold; expand them as needed for your markets.

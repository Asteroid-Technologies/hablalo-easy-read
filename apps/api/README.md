# @hablalo/api

The Easy Read API (`POST /api/simplify`), a Cloudflare Worker built with Hono.
It uses the `@hablalo/easy-read` toolkit from `packages/core` and Workers AI through a binding (no API keys).

## Run it locally

```bash
pnpm install
pnpm --filter @hablalo/api dev:local   # no Cloudflare login, AI binding disabled
pnpm --filter @hablalo/api dev         # needs `npx wrangler login`, uses Workers AI remotely
pnpm --filter @hablalo/api test        # Vitest inside the Workers runtime, AI is always faked
```

`pnpm dev` (`wrangler dev`) needs `npx wrangler login` first, because the AI binding is always remote.
`pnpm dev:local` (`wrangler dev --local`) starts without a login but without AI: every route works
except `POST /api/simplify`, which answers `502 ai_error`.
Workers AI only runs on Cloudflare, so a real simplification needs `dev` and a logged-in account
(free plan, 10,000 neurons per day).

The Worker also serves the web build (`apps/web/dist`) as Static Assets: run `pnpm build` first and open
`http://127.0.0.1:8787/`. Only `/api/*` runs the Worker; any other path returns the page (SPA).
Deploy steps are in [`docs/deployment.md`](../../docs/deployment.md).

## Variables

Copy `.dev.vars.example` to `.dev.vars` (ignored by git) to override them locally.
Defaults live in `wrangler.jsonc`.

| Name              | Default                         | Meaning                                                                                  |
| ----------------- | ------------------------------- | ---------------------------------------------------------------------------------------- |
| `MODEL`           | `@cf/google/gemma-4-26b-a4b-it` | Workers AI model. Empty uses the default.                                                |
| `ALLOWED_ORIGINS` | empty                           | Extra comma-separated origins allowed by CORS, or `*`. Empty allows only the own origin. |

Models in `THINKING_TOGGLE_MODELS` (`apps/api/src/simplify.ts`) are called with `chat_template_kwargs: { enable_thinking: false }`. A reasoning model outside that list may spend its tokens reasoning and return `empty_result`.

Production secrets, if ever needed, are set with `wrangler secret put <NAME>`. Never commit them.
`wrangler.jsonc` has no account id: Wrangler takes it from the logged-in account.

## API

`POST /api/simplify` with `{"text": "...", "lang": "es" | "pt" | "en", "level": "easy" | "very"}`.
`lang` and `level` are optional (`es`, `easy`). Texts longer than 6000 characters are cut.
The answer is `{"lines": [{"text": "...", "keywords": ["..."]}]}`.

Errors are `{"error": "<code>"}`:

| Status | Code                                              |
| ------ | ------------------------------------------------- |
| 400    | `invalid_json`, `invalid_request`, `empty_text`   |
| 403    | `origin_not_allowed`                              |
| 404    | `not_found`                                       |
| 405    | `method_not_allowed`                              |
| 413    | `payload_too_large` (body over 64 KB)             |
| 429    | `rate_limited`, `quota_exceeded` (daily AI quota) |
| 502    | `ai_error`, `empty_result`                        |

```bash
curl -X POST http://127.0.0.1:8787/api/simplify \
  -H "Content-Type: application/json" \
  -d '{"text":"La escuela permanecerá cerrada el lunes por trabajos de mantenimiento.","lang":"es","level":"easy"}'
```

## Rate limit

`RATE_LIMITER` uses the Workers Rate Limiting binding: 20 requests per 60 seconds per client.
The key is the SHA-256 of `CF-Connecting-IP`; the IP itself is never stored, logged nor returned.
The limit is approximate and counted per Cloudflare location, so a client can get a few more
requests through when traffic reaches several locations. Availability on the Free plan is checked
at deploy time (F5); the code depends on a small `RateLimiter` interface so the implementation
can be swapped without touching the rest.

## Privacy

- Texts are only sent to the model and returned. They are never stored nor logged.
- `observability` is disabled, there is no logger and ESLint forbids `console` in `src/`.
- Error responses never include the text nor the AI error message.

## Capture real AI outputs

`scripts/capture-ai-fixtures.mjs` sends only the project's own examples (school, rights, vaccines
in es, pt and en, easy and very: 18 requests) to Workers AI and saves the raw answers to
`packages/core/test/fixtures/ai-captured.json`. It needs a Cloudflare login and uses part of the
free daily quota.

```bash
npx wrangler login
pnpm --filter @hablalo/easy-read build
pnpm --filter @hablalo/api capture:ai -- --dry-run   # shows the plan, sends nothing
pnpm --filter @hablalo/api capture:ai
```

If the remote AI binding cannot be used from the script, run `pnpm --filter @hablalo/api dev`
and send the same texts with the `curl` above.

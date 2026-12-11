# Deployment

One Cloudflare Worker, `hablalo-easy-reading`, serves both parts of the project:

| Path             | What answers                                                                                           |
| ---------------- | ------------------------------------------------------------------------------------------------------ |
| `/api`, `/api/*` | The API (`apps/api`, Hono). For example `POST /api/simplify`.                                          |
| Any other path   | The web build (`apps/web/dist`) as Static Assets. Unknown paths return `index.html` (single-page app). |

Page and API share the same origin, so the web calls `/api/simplify` directly: no `VITE_API_URL`, no CORS preflight.
Everything is configured in [`apps/api/wrangler.jsonc`](../apps/api/wrangler.jsonc). See also [ADR 0007](adr/0007-one-worker-for-web-and-api.md).

All URLs in this guide are placeholders: replace `<your-subdomain>` and `https://your-web.example.com` with your own.

> **Provisional demo.** The public demo at [https://hablalo-easy-reading.vercel.app/](https://hablalo-easy-reading.vercel.app/)
> only hosts the web, without the API, so it always shows the basic version without AI. It will be replaced by the Worker URL.
>
> `prototype/DEPLOY.md` describes how the first prototype was deployed. It is only a historical reference.

## How it works

- `wrangler.jsonc` sets `assets.directory: "../web/dist"`, `not_found_handling: "single-page-application"`
  and `run_worker_first: ["/api", "/api/*"]`. Every `/api/*` request goes through the Worker
  (for example `GET /api/other` answers `404 {"error":"not_found"}`).
- `ALLOWED_ORIGINS` is empty in production: the API only accepts its own origin, or requests without an `Origin` header.
  A browser request from another origin gets `403 origin_not_allowed`, without `Access-Control-Allow-Origin`.
- [`apps/web/public/_headers`](../apps/web/public/_headers) adds a Content Security Policy and other security headers to the web
  (see [Security headers](#security-headers)).
- If the AI fails or the daily quota is used up, the API answers `429` or `502` and the web shows the basic version with a warning.

## Deploy with Workers Builds

The Worker is deployed by **Workers Builds**, connected to the repository. There are no Cloudflare tokens in the CI or in the repository.
The account owner does these steps once in the Cloudflare dashboard:

1. **Workers & Pages → Create → Import a repository**, choose the Git provider and allow access to the repository.
2. **Project name:** `hablalo-easy-reading`. It must be the same as `name` in `wrangler.jsonc`.
3. **Production branch:** `main`.
4. **Non-production branch builds / preview builds:** disabled. Only `main` is deployed.
5. **Root directory:** `/` (repository root).
6. **Build command:** `corepack enable && pnpm install --frozen-lockfile && pnpm build`
7. **Deploy command:** `pnpm --filter @hablalo/api exec wrangler deploy`
8. **Build variables** (not secret): `NODE_VERSION=24` if the build log does not show Node 24.
   Check in the log that pnpm is the version of `packageManager` (`pnpm@11`).
9. No secrets are needed: Workers AI and the rate limit are bindings. **Do not add `account_id` to the repository.**

The Worker is then published at `https://hablalo-easy-reading.<your-subdomain>.workers.dev`,
or on a custom domain if you add one in Cloudflare.

### Deploy by hand

From a machine logged in to the Cloudflare account:

```bash
pnpm install
pnpm build                                        # builds apps/web/dist, served by the Worker
pnpm --filter @hablalo/api exec wrangler login
pnpm --filter @hablalo/api exec wrangler deploy
```

Wrangler takes the account from the login. Never commit API tokens. If a CI ever deploys instead of Workers Builds,
use its `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` environment variables, stored as protected secrets.

## Check after deploying

```bash
URL=https://hablalo-easy-reading.<your-subdomain>.workers.dev
curl -i $URL/                       # 200 HTML with Content-Security-Policy
curl -i $URL/any-path               # 200 HTML (single-page app)
curl -i $URL/api/other              # 404 {"error":"not_found"}
curl -i -X POST $URL/api/simplify -H "Content-Type: application/json" \
  -d '{"text":"La escuela permanecerá cerrada el lunes.","lang":"es","level":"easy"}'
                                    # 200 {"lines":[...]}, or a controlled 429 / 502
```

Also check by hand at 390 px and on desktop: an example, your own text, a PDF, Listen, Dictate and Print.
The browser console must not show CSP violations. The page footer shows the ARASAAC attribution, required by its CC BY-NC-SA license.

## Configuration (`apps/api/wrangler.jsonc`)

| Setting                      | Value in the repository            | Notes                                                                                                |
| ---------------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `name`                       | `hablalo-easy-reading`             | Worker name. Must match the Workers Builds project name.                                             |
| `assets`                     | `../web/dist`, SPA, `/api/*` first | Serves the web build. Run `pnpm build` before deploying.                                             |
| `vars.MODEL`                 | `@cf/google/gemma-4-26b-a4b-it`    | Workers AI model. Empty uses the same default. See `THINKING_TOGGLE_MODELS` in `apps/api/README.md`. |
| `vars.ALLOWED_ORIGINS`       | empty                              | Extra origins allowed by CORS. Empty allows only the Worker's own origin.                            |
| `ai.binding`                 | `AI`                               | Workers AI binding. No API key.                                                                      |
| `ratelimits[0].namespace_id` | `"1001"`                           | Id of the rate limit namespace chosen by the project. It is not a secret.                            |
| `ratelimits[0].simple`       | 20 requests / 60 s                 | Per client, keyed by a SHA-256 hash of the IP.                                                       |
| `observability.enabled`      | `false`                            | Keep it disabled: the project does not log requests.                                                 |

`namespace_id` is a number you choose for the Workers Rate Limiting binding. It must be unique among the rate limit
bindings of your Cloudflare account; change it in your fork if it collides with another one.

### `ALLOWED_ORIGINS`

Keep it empty in production: the web and the API share the origin, so nothing else is needed.
Add an origin only if another site must call the API from the browser, for example a web hosted elsewhere:

```jsonc
"vars": {
  "ALLOWED_ORIGINS": "https://your-web.example.com"
}
```

- Origins are exact, with no wildcards and no trailing slash. `*` allows every origin: never use it in production.
- CORS only protects against other web pages. Clients without an `Origin` header (like `curl`) are still accepted, with the rate limit.
- For local development, `apps/api/.dev.vars.example` allows the Vite dev server (`http://localhost:5173`). Copy it to `apps/api/.dev.vars`.

You can also override variables in the Cloudflare dashboard (Worker → Settings → Variables and Secrets).
A value set there is replaced on the next deploy unless you deploy with `--keep-vars`.

### Secrets

The API needs no secrets today. If a secret is ever needed, set it with:

```bash
pnpm --filter @hablalo/api exec wrangler secret put <NAME>
```

Never put real values in `wrangler.jsonc`, `.dev.vars.example` or any committed file. Locally, use `apps/api/.dev.vars` (ignored by git).

### Workers AI quota

The free plan includes **10,000 neurons per day**, renewed at 00:00 UTC.
When the quota is used up, the API answers `429 quota_exceeded` and the web shows the basic version with a warning.
Check the usage in the Cloudflare dashboard (AI → Workers AI). If you change the model, choose one available on your plan.

## Security headers

`apps/web/public/_headers` is copied to `dist/` and applied by Cloudflare Static Assets, in production and in `wrangler dev`
(not by `vite dev` nor `vite preview`). It sets:

- `Content-Security-Policy`: only this site, ARASAAC (`api.arasaac.org` for searches, `static.arasaac.org` for images)
  and `data:` images. No inline scripts, no `eval`, no frames. Zod runs with `jitless: true` (`apps/web/src/lib/zodJitless.ts`)
  so it never needs `new Function`.
- `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `Cross-Origin-Opener-Policy: same-origin`.
- `Permissions-Policy`: only the microphone (for dictation) on this site; camera, location and other sensors disabled.

If you add a new external origin (an image host, an API), add it to the CSP or the browser will block it.

## What must never be committed

- `.env`, `.env.*`, `.dev.vars` and `.dev.vars.*` (except `.dev.vars.example`, which has no secrets).
- `account_id`, API tokens, keys or certificates.
- Real `workers.dev` subdomains or internal URLs in documentation; use placeholders.

`.gitignore` already covers these files. The GitLab pipeline runs gitleaks on the whole history (job `gitleaks` in `.gitlab-ci.yml`).
If the repository is published on GitHub, also enable secret scanning in **Settings → Code security**.

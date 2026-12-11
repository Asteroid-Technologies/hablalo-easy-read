# 0007. One Worker for the web and the API

- Status: Accepted
- Date: 2026-12-11

## Context

The AI only runs on Cloudflare (see [0002](0002-workers-ai-through-binding.md)). The web is a static Vite build.
Hosting the web somewhere else makes the API cross-origin: it needs CORS open to that origin, a build-time `VITE_API_URL`
and one more service to configure. A provisional deployment of the web alone on Vercel showed the risk:
without `VITE_API_URL` it called a path that does not exist and always fell back to the basic version.

## Decision

- One Cloudflare Worker serves the web build as Static Assets and the API under `/api/*` (`assets` and `run_worker_first` in `apps/api/wrangler.jsonc`).
- The web calls `/api/simplify` on the same origin. `ALLOWED_ORIGINS` is empty in production, so the API only accepts its own origin.
- `apps/web/public/_headers` sets a Content Security Policy and other security headers, applied by Static Assets.
- Workers Builds, connected to the repository, deploys `main`. There are no Cloudflare tokens in the repository or the CI.

## Consequences

- One service, one origin: no CORS setup, no `VITE_API_URL` in production, and the AI works as soon as the Worker is deployed.
- The CSP blocks any origin not listed in `_headers`; a new external service must be added there.
- Web and API are always deployed together, from the same commit.
- See [`docs/deployment.md`](../deployment.md).

## Alternatives considered

- Web on Vercel and API on a separate Worker: two services, cross-origin CORS and a build variable to keep in sync. Used only as a provisional demo.

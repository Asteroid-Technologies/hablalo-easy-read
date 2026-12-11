# 0002. Workers AI through a binding, without API keys

- Status: Accepted
- Date: 2026-12-02

## Context

The simplification needs a language model. Keys for external AI providers must be stored, rotated and kept out of the repository,
and the project needs a free option for a public demo.

## Decision

The API is a Cloudflare Worker that calls Workers AI through the `AI` binding declared in `wrangler.jsonc`.
The model is set with the `MODEL` variable (default `@cf/google/gemma-4-26b-a4b-it`).
Only `apps/api` calls the AI.

## Consequences

- No API keys or secrets in the repository or in the Worker.
- The free plan has a daily quota (10,000 neurons). When it is used up the API answers `429 quota_exceeded` and the web falls back (see [0003](0003-fallback-without-ai.md)).
- Local development with real AI needs a Cloudflare login (`wrangler dev`); `wrangler dev --local` runs without AI.
- Changing the provider means changing only `apps/api`; the prompt and the parser stay in `packages/core`.

## Alternatives considered

- External AI APIs with keys: need secret management and are not free.
- AI in the browser: too heavy for low-end phones.

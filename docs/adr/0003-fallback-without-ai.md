# 0003. The page works without AI

- Status: Accepted
- Date: 2026-12-02

## Context

The AI can fail, be slow, return an invalid answer or run out of quota. People who need easy read should not get an error page.

## Decision

- Manual examples (`apps/web/src/examples/examples.json`) show hand-made lines and never call the API.
- If the API fails (error status, network error, invalid answer, no lines or 25 seconds without answer), the web shows a short warning
  and the result of `basicSimplify` from `packages/core`, a rule-based version without AI.
- A build with `VITE_API_URL=` (empty) never calls the API.

## Consequences

- The page is always usable, also for local development and forks without a Cloudflare account.
- The basic version is less simple than the AI version; the warning tells the reader.
- Tests cover the fallback paths with a mocked network.

## Alternatives considered

- Showing only an error message: leaves the reader with nothing.

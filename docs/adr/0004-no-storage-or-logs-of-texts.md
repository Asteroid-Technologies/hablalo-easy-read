# 0004. No storage and no logs of texts

- Status: Accepted
- Date: 2026-12-02

## Context

The texts people adapt can be private: health instructions, school notes about a child, legal letters.

## Decision

- The API sends the text only to the model and returns the answer. It has no database and no logger.
- `observability` is disabled in `wrangler.jsonc`, and ESLint forbids `console` in `apps/api/src`.
- Error responses only contain an error code, never the text nor the AI error message.
- The rate limit key is a SHA-256 hash of the client IP; the IP is never stored, logged nor returned.
- The web reads files in the browser and keeps preferences only in `localStorage`. No cookies, no analytics.

## Consequences

- No personal data to protect, export or delete.
- Debugging production problems is harder: there are no request logs. Problems must be reproduced with made-up texts.
- Contributors must keep these rules (see `CONTRIBUTING.md` and the pull request checklist).

## Alternatives considered

- Logs without the text: still risky (errors may echo the input) and not needed today.

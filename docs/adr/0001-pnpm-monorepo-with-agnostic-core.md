# 0001. pnpm monorepo with a runtime-agnostic core

- Status: Accepted
- Date: 2026-12-01

## Context

The same easy-read logic (prompt, parsing the AI answer, fallback, pictogram search, render) is needed by the API,
by the web page and, in the future, by other organizations that want to use it as a toolkit.

## Decision

Use a pnpm workspace with `apps/web`, `apps/api` and `packages/core`.
`packages/core` (`@hablalo/easy-read`) has no UI and no runtime globals: ESLint forbids `document`, `window`, `localStorage`,
React, `process`, `Buffer` and `require` in it. External services such as `fetch` are injected (`FetchLike`).
Versions are pinned exactly and shared through one lockfile.

## Consequences

- The toolkit runs in the browser, in Workers and in Node without changes, and can be tested in isolation.
- Contracts (Zod schemas, error codes) live in one place and are shared by API and web.
- Changes to exports of `packages/core` affect both apps and must stay compatible.

## Alternatives considered

- Separate repositories: harder to keep the contract in sync.
- Logic inside the web only: the API and other users could not reuse it.

# Architecture

Háblalo Easy Read is a pnpm monorepo with three packages.

| Package         | Name                 | Runtime            | Role                                                                       |
| --------------- | -------------------- | ------------------ | -------------------------------------------------------------------------- |
| `packages/core` | `@hablalo/easy-read` | Any (no UI, no IO) | Shared logic: prompt, parser, fallback, pictogram finder, render, schemas. |
| `apps/api`      | `@hablalo/api`       | Cloudflare Workers | `POST /api/simplify`. The only package that calls the AI.                  |
| `apps/web`      | `@hablalo/web`       | Browser            | The React page. Served by the API Worker as static files.                  |

## `packages/core`

The toolkit does not depend on any UI or runtime. ESLint forbids `document`, `window`, `localStorage`, React and Node globals in it.
External services are injected (for example `createPictogramFinder` receives a `FetchLike` function).

| Module          | Exports                                                                     |
| --------------- | --------------------------------------------------------------------------- |
| `schemas.ts`    | Zod schemas and types: request, response, lines, error codes and status.    |
| `constants.ts`  | Languages, levels, `MAX_CHARS` (6000), `truncateText`, ARASAAC attribution. |
| `prompt.ts`     | `buildPrompt(lang, level)`: the easy-read instructions for the model.       |
| `parse.ts`      | `readAiText`, `parseLines`: turn the model answer into validated lines.     |
| `fallback.ts`   | `basicSimplify`: a simple rule-based version used when there is no AI.      |
| `pictograms.ts` | `createPictogramFinder`: searches ARASAAC for each keyword, with cache.     |
| `render.ts`     | `renderHtml`, `renderJson`, `escapeHtml`, `isSafeImageUrl`.                 |

## `apps/api`

A Cloudflare Worker built with Hono. `createApp()` in `src/app.ts` chains:

1. `cors`: CORS headers. Only the Worker's own origin is allowed, plus any origin listed in `ALLOWED_ORIGINS` (empty in production).
2. `originGuard`: answers `403 origin_not_allowed` to browsers from other origins.
3. `rateLimit`: 20 requests per minute per client, keyed by a SHA-256 hash of the IP.
4. `bodyLimit`: 64 KB.
5. `simplifyHandler`: validates the body, cuts the text to 6000 characters, calls Workers AI with `buildPrompt`, parses the answer with `parseLines`.

The same Worker serves the web build (`apps/web/dist`) as Static Assets: only `/api` and `/api/*` run the Worker code,
any other path returns the page. Workers AI is used through the `AI` binding, so there are no API keys. Errors are always `{"error": "<code>"}`.
See [api.md](api.md) and [`apps/api/README.md`](../apps/api/README.md).

## `apps/web`

A React 19 + Vite page. Global state uses `useReducer` and context providers in `src/state/`.
Pure logic lives in `src/lib/`, effects in `src/hooks/`, and each component has its own `.css` file.
Interface texts are in `src/locales/{es,pt,en}.json` (i18next).

The page calls `/api/simplify` on the same origin. `VITE_API_URL` can change that URL at build time; production does not need it.
`public/_headers` sets a Content Security Policy and other security headers (see [deployment.md](deployment.md#security-headers)).
Pictograms are searched and loaded by the browser directly from ARASAAC.

## Request flow

```mermaid
sequenceDiagram
    actor User
    participant Web as apps/web (browser)
    participant API as apps/api (Worker)
    participant AI as Workers AI
    participant ARASAAC as ARASAAC

    User->>Web: Writes, dictates or opens a PDF/TXT file
    alt Text of a manual example
        Web->>Web: Uses the hand-made lines (no API call)
    else Any other text
        Web->>API: POST /api/simplify {text, lang, level}
        API->>API: CORS, origin check, rate limit, body limit, validation
        API->>AI: buildPrompt + text
        AI-->>API: Model answer
        API->>API: parseLines
        API-->>Web: {lines: [{text, keywords}]}
        opt API error, timeout (25 s) or invalid answer
            Web->>Web: basicSimplify + short warning
        end
    end
    loop Each keyword
        Web->>ARASAAC: Search pictogram
        ARASAAC-->>Web: Pictogram id and image
    end
    Web-->>User: Easy-read lines with pictograms
```

## Fallback without AI

The page never breaks when the AI is not available:

- Texts of the manual examples (`apps/web/src/examples/examples.json`) show hand-made lines and never call the API.
- If the API fails (error status, network error, invalid answer, no lines or 25 seconds without answer),
  the page shows a short warning and the version made by `basicSimplify` from `packages/core`.
- If the web is built with `VITE_API_URL=` (empty), it never calls the API and always shows the basic version, without a warning.
- If ARASAAC has no pictogram for a keyword (or does not answer), the page shows the first letter of the word in its place.

## Privacy

- The API sends the text only to the model and returns the answer. It never stores nor logs texts.
  `observability` is disabled, there is no logger and ESLint forbids `console`. Errors never include the text.
- The rate limit key is a SHA-256 hash of the client IP. The IP itself is never stored, logged nor returned.
- The browser reads PDF and TXT files locally with PDF.js, loaded on demand and served from the site.
- Preferences are saved in `localStorage["her-prefs"]`. No cookies, no analytics, no CDNs.
- The Content Security Policy only allows this site and ARASAAC, so the page cannot load scripts or send data anywhere else.
- The only third-party requests are the simplify API and ARASAAC. Dictation and online voices are browser features
  (see [`apps/web/README.md`](../apps/web/README.md)).

## Decisions

The reasons behind this design are in the [architecture decision records](adr/).

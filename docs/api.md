# API

The source of truth is the code: `packages/core/src/schemas.ts` (contract and error codes) and `apps/api/src/app.ts` (routes and middlewares).
How to run the API locally, its variables and the rate limit are explained in [`apps/api/README.md`](../apps/api/README.md).

## `POST /api/simplify`

Turns a text into easy-read lines with keywords for pictograms.

### Request

`Content-Type: application/json`

```json
{ "text": "La escuela permanecerá cerrada el lunes.", "lang": "es", "level": "easy" }
```

| Field   | Type                     | Required | Default  | Notes                                                     |
| ------- | ------------------------ | -------- | -------- | --------------------------------------------------------- |
| `text`  | string                   | Yes      |          | Must not be empty after trimming. Cut to 6000 characters. |
| `lang`  | `"es"`, `"pt"` or `"en"` | No       | `"es"`   | Language of the text and of the answer.                   |
| `level` | `"easy"` or `"very"`     | No       | `"easy"` | `easy` is "Simple", `very` is "Very simple".              |

### Answer

`200 OK`

```json
{
  "lines": [
    { "text": "No hay escuela el lunes.", "keywords": ["lunes", "escuela"] },
    {
      "text": "Están arreglando el edificio.",
      "keywords": ["arreglar"],
      "backups": ["herramienta"]
    }
  ]
}
```

Each line has a non-empty `text`, up to 2 `keywords` and, optionally, up to 2 `backups`. The web looks up each keyword in ARASAAC; when a keyword has no pictogram it tries the backups and then other words of the sentence.

### Errors

Errors are `{"error": "<code>"}`. They never include the text nor the AI error message.

| Status | Code                 | When                                                         |
| ------ | -------------------- | ------------------------------------------------------------ |
| 400    | `invalid_json`       | The body is not valid JSON.                                  |
| 400    | `invalid_request`    | The body is not an object, or `lang` or `level` are invalid. |
| 400    | `empty_text`         | `text` is missing or empty.                                  |
| 403    | `origin_not_allowed` | A browser `Origin` that is not in `ALLOWED_ORIGINS`.         |
| 404    | `not_found`          | Any other path.                                              |
| 405    | `method_not_allowed` | A method other than `POST` (or `OPTIONS` for CORS).          |
| 413    | `payload_too_large`  | Body over 64 KB.                                             |
| 429    | `rate_limited`       | More than 20 requests in 60 seconds from the same client.    |
| 429    | `quota_exceeded`     | The daily Workers AI quota is used up.                       |
| 502    | `ai_error`           | The AI failed or an unexpected error happened.               |
| 502    | `empty_result`       | The AI answered, but no valid lines could be read.           |

### Limits

| Limit       | Value                                           | Where                            |
| ----------- | ----------------------------------------------- | -------------------------------- |
| Text length | 6000 characters (longer texts are cut)          | `MAX_CHARS` in `packages/core`   |
| Body size   | 64 KB                                           | `MAX_BODY_BYTES` in `apps/api`   |
| Rate limit  | 20 requests per 60 seconds per client (approx.) | `ratelimits` in `wrangler.jsonc` |
| Keywords    | Up to 2 per line                                | `LineSchema` in `packages/core`  |
| Lines       | Up to 14 (`easy`) or 12 (`very`)                | `LEVELS` in `packages/core`      |
| AI quota    | Workers AI free daily quota (10,000 neurons)    | Cloudflare account               |

### CORS

- The Worker's own origin is always allowed. The web is served from that origin, so it needs nothing else.
- `ALLOWED_ORIGINS` adds a comma-separated list of exact origins, or `*`. It is empty in production; `apps/api/.dev.vars.example` adds the Vite dev server for local development.
- Browser requests from other origins get `403 origin_not_allowed`.
- Requests without an `Origin` header (for example `curl`) are not blocked by CORS. The rate limit still applies.

### Example

```bash
curl -X POST https://your-api.example.com/api/simplify \
  -H "Content-Type: application/json" \
  -d '{"text":"La escuela permanecerá cerrada el lunes por trabajos de mantenimiento.","lang":"es","level":"easy"}'
```

## Use the toolkit without the API

`@hablalo/easy-read` (`packages/core`) exports the same pieces the API uses (`buildPrompt`, `parseLines`, `basicSimplify`,
`createPictogramFinder`, `renderHtml`, `renderJson` and the Zod schemas), so another runtime can reuse them with its own AI provider.
See `packages/core/src/index.ts`.

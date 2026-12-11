# Security policy

## Supported versions

Only the `main` branch is supported. There are no released versions yet.

| Version          | Supported |
| ---------------- | --------- |
| `main`           | Yes       |
| Any other branch | No        |

## Report a vulnerability

**Do not open a public issue, pull request or discussion for a security problem.**

Report it privately with GitHub Private Vulnerability Reporting:

1. Go to the **Security** tab of this repository.
2. Choose **Report a vulnerability**.
3. Fill in the form. Only the maintainers can see it.

Please include:

- What the problem is and what an attacker could do with it.
- The affected part (`apps/api`, `apps/web` or `packages/core`) and the commit or URL.
- Steps to reproduce it, or a small proof of concept.
- Your browser and operating system, if it matters.

Do not include real personal texts. Use made-up examples.

## What to expect

This is a small project maintained on a best-effort basis, so we cannot promise fixed response times:

- We confirm we received the report as soon as we can.
- We review it, tell you what we found and keep you updated while we work on a fix.
- We agree on a disclosure date with you. Serious problems get priority.
- If you want, we credit you in the advisory.

## Scope

In scope:

- `apps/api`: the Cloudflare Worker with `POST /api/simplify` (CORS, origin check, rate limit, body limit, AI answer handling).
- `apps/web`: the web page (for example XSS, unsafe image URLs, file reading, data sent to third parties, gaps in the Content Security Policy of `apps/web/public/_headers`).
- `packages/core`: the toolkit (prompt, parser, HTML render, pictogram finder).
- Secrets or personal data committed to the repository.

Out of scope:

- Cloudflare, Vercel, Workers AI or ARASAAC services themselves. Report those to their owners.
- Browser features such as speech recognition or online voices (see [`apps/web/README.md`](apps/web/README.md)).
- Rate limit or AI quota exhaustion without another impact, and reports from automated scanners without a proof of impact.

## Privacy by design

- The worker sends texts only to the AI model and returns the answer. It never stores nor logs them.
- Worker `observability` is disabled in `apps/api/wrangler.jsonc`, there is no logger and ESLint forbids `console`.
- Error responses only have an error code. They never include the text nor the AI error message.
- The rate limit uses a SHA-256 hash of the client IP. The IP itself is never stored, logged nor returned.
- The web page reads files in the browser and saves preferences only in `localStorage`. No cookies and no CDNs.

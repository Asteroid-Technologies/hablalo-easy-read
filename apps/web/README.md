# @hablalo/web

The Easy Read web page, built with React, TypeScript and Vite.
It uses the `@hablalo/easy-read` toolkit from `packages/core`.

## Run it locally

```bash
pnpm install
pnpm --filter @hablalo/web dev        # http://localhost:5173
pnpm dev                              # web and API together (the API needs `npx wrangler login`)
pnpm --filter @hablalo/web build      # production build in apps/web/dist
pnpm --filter @hablalo/web preview    # serves the build
pnpm --filter @hablalo/web test       # Vitest + Testing Library (jsdom)
```

The dev server forwards `/api` to `http://127.0.0.1:8787`, where `wrangler dev` runs `apps/api`.

## The simplify API

The page sends `POST` requests with `{ text, lang, level }` to the simplify API.
The text is cut to 6000 characters before sending (`truncateText` from the toolkit).
Correct answers are kept in memory, so the same text, language and level is asked only once.

| Setting                                      | Result                                                                                    |
| -------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `VITE_API_URL` not set                       | uses `/api/simplify` on the same site (default)                                           |
| `VITE_API_URL=https://…/api/simplify`        | uses that URL (fixed at build time)                                                       |
| `VITE_API_URL=` (empty)                      | no AI: the page always shows the basic version, without a warning                         |
| `?api=https://…/api/simplify` in the address | development only (`pnpm dev`): uses that URL for this visit; ignored in production builds |

The page never breaks when the AI is not available:

- The text of a manual example (any language, extra spaces ignored) shows its hand-made lines and never calls the API.
- If the API fails (any error status, network error, invalid answer, no lines or 25 seconds without answer),
  the page shows a short warning and the basic version made by `basicSimplify`.

### Try it without the API

```bash
pnpm --filter @hablalo/web dev                       # no wrangler: the proxy fails, you see the warning and the basic version
VITE_API_URL= pnpm --filter @hablalo/web dev         # no API at all: basic version, no warning, no request
```

You can also put `VITE_API_URL=` in `apps/web/.env.local`.

## Security headers

`public/_headers` is copied to `dist/` and applied by Cloudflare Static Assets in production and in `wrangler dev`
(not by `vite dev` nor `vite preview`). The Content Security Policy only allows this site, ARASAAC
(`api.arasaac.org` for searches, `static.arasaac.org` for images) and `data:` images; no inline scripts, no `eval`.
Zod runs with `jitless: true` (`src/lib/zodJitless.ts`) so it never tries `new Function` under that policy.

## Reading PDF and TXT files

The "+" menu reads a PDF or TXT file in the browser. The file is never uploaded.

- Only PDF and TXT files are accepted, up to 20 MB. Other files show "No pude leer ese archivo." / "I couldn't read that file.".
- PDF text is extracted with [PDF.js](https://mozilla.github.io/pdf.js/) (`pdfjs-dist`, Apache License 2.0), only from the first 20 pages.
- PDF.js is loaded only when a PDF is chosen, in its own chunk. Its worker (`pdf.worker.min-*.mjs`) is served from this site, never from a CDN.
  No CMaps, standard fonts or WebAssembly files are requested.
- Scanned PDFs (images without text), password-protected PDFs and damaged files show the same error.
- The app uses the legacy build of PDF.js (`pdfjs-dist/legacy/build`), which adds polyfills for the newest JavaScript features.
  It still needs `Promise.withResolvers` (Chrome and Edge 119, Firefox 121, Safari 17.4 or newer). On an older browser the PDF shows the error; TXT files still work.
- Text read from a file is cut to the first 6000 characters, the same limit as the simplify API.

## Privacy: dictation and reading aloud

This page does not send text or audio to any server of its own or of third parties, except the text sent to the simplify API (see above).
The browser features used for the microphone and for reading aloud are different:

- **Dictation** uses the browser's speech recognition (Web Speech API).
  Chrome and Edge send the audio to Google or Microsoft servers to turn it into text. Safari may use Apple servers.
  Firefox does not support it, so the microphone only shows a message.
  These requests are made by the browser itself and do not appear in DevTools.
- **Reading aloud** uses the browser's speech synthesis. Some "online" voices (for example "Google español" in Chrome) send the text to the voice provider.
  The page prefers a voice installed on the device (`localService`) for the language of the text. If there is none, it uses an online voice of the same language, for every sentence. If the device has no voice in that language, the page shows a message and does not read. If the browser lists no voices, the browser chooses the voice.
  If no voice is installed for that language, the browser may read with another language's voice.

To avoid sending anything to those providers: do not use the microphone, and install the system voices for Spanish, Portuguese and English
(Windows: Settings → Time & language → Speech; macOS: System Settings → Accessibility → Spoken Content; Android and iOS: text-to-speech settings).

Some browsers only allow reading aloud right after a tap. If "Read it to me" ends without sound, tap "Listen".

## Display preferences

The "Accessibility" button opens a panel with the text size, high contrast, dark mode, an easier-to-read font and the voice speed.
The choices and the interface language are saved only in this browser, in `localStorage["her-prefs"]`
(for example `{"fs":0,"hc":false,"dark":false,"dys":false,"rate":0.9,"lang":"es"}`).
They are applied before the page is drawn. No cookies are used and the preferences are never sent to any server.
If the browser blocks `localStorage`, the preferences still work until the page is closed.

## End-to-end and accessibility tests

The end-to-end tests use [Playwright](https://playwright.dev/) and [axe-core](https://github.com/dequelabs/axe-core) (`@axe-core/playwright`).
They live in `e2e/` and are not part of `pnpm test` (Vitest).

```bash
pnpm --filter @hablalo/web e2e:install   # once: downloads Chromium, Firefox and WebKit for Playwright
pnpm e2e                                 # from the repository root (same as pnpm --filter @hablalo/web e2e)
pnpm --filter @hablalo/web exec playwright test --project chromium-1280   # one project only
pnpm --filter @hablalo/web exec playwright show-report                     # last HTML report
```

The same commands work on Windows, macOS and Linux.

- The tests run against the production build: Playwright runs `vite build` and serves `dist` with `vite preview` on `http://127.0.0.1:4327`.
  If something is already listening on that port, it is reused.
- Projects: `chromium-390` (390×844, touch) and `chromium-1280` (1280×800) run every test.
  `firefox-390`, `firefox-1280`, `webkit-390` and `webkit-1280` run the tests tagged `@smoke`
  (first load, examples, AI fallback, accessibility panel, "How does it work?" and axe on the home and results pages).
  The horizontal overflow matrix (`overflow.spec.ts`) runs only in `chromium-1280`, with its own screen sizes.
- Nothing leaves the machine. Every request is checked:
  - `/api/simplify` is answered by the test (`page.route`): success, `429 quota_exceeded`, `500 ai_error` or a network error.
    No request reaches `wrangler dev`.
  - ARASAAC is mocked: searches return a fixed id for each keyword and images are SVG squares made by the test.
    No ARASAAC pictogram is stored in this repository.
  - Any other origin, or an `/api` request without a mock, makes the test fail. So does any page error or unexpected `console.error`.
- Speech synthesis and speech recognition are replaced with fakes, so the tests do not need voices or a microphone.
- The PDF and TXT files are built by the tests (`e2e/support/files.ts`).
- axe checks the WCAG 2.0, 2.1 and 2.2 A and AA rules (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`) in the main states,
  in the light, dark and high contrast themes, at 390 and 1280 px. Any violation fails the test.
  The `best-practice` rules are only reported (as annotations and JSON attachments in the HTML report).
  Exceptions are only allowed in `e2e/a11y/exceptions.ts`, with the rule, the selector, the reason and the approval; the test fails if an exception is no longer needed.

`pnpm --filter @hablalo/web e2e:live` runs one optional test (`e2e/live.spec.ts`) that loads a manual example with the real ARASAAC service.
It is not part of `pnpm e2e`.

These checks are still manual: Windows high contrast (`forced-colors`), screen readers (NVDA, VoiceOver),
browser zoom at 200 % and 400 %, real Android and iOS devices, Safari (Playwright's WebKit is not Safari) and the real AI.

Playwright (Apache License 2.0) and axe-core with `@axe-core/playwright` (Mozilla Public License 2.0) are development tools only.
They are not part of the build in `dist`.

## Licenses

The code is under the Apache License 2.0. Third-party notices (PDF.js, Material Icons, fonts, ARASAAC) are in [`NOTICE`](../../NOTICE).
The logo and the name "Háblalo" are not under the Apache License 2.0 (see [`brand/README.md`](../../brand/README.md)).
`pnpm --filter @hablalo/web build` also writes `dist/third-party-licenses.md` with the licenses of the bundled dependencies.

## Notes

- Interface texts live in `src/locales/{es,pt,en}.json` (i18next). All three files have the same keys.
- The logo and favicon come from `brand/` at the repository root through the Vite alias `@brand`.
  They are trademarks and are not under the Apache License 2.0 (see `brand/README.md`).
- Fonts are served from this site with `@fontsource` (SIL Open Font License). No external font CDN.
- CI: `.gitlab-ci.yml` at the repository root runs lint, format check, typecheck, unit tests, gitleaks, the web build and the Chromium e2e tests (390 and 1280 px) on merge requests and on pushes to `main` and `nueva-arquitectura` (e2e is manual there).

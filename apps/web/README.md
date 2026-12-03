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
  The page prefers a voice installed on the device (`localService`) for the language of the text. If there is none, the browser chooses the voice.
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

## Licenses

The code is under the Apache License 2.0. Third-party notices (PDF.js, Material Icons, fonts, ARASAAC) are in [`NOTICE`](../../NOTICE).
The logo and the name "Háblalo" are not under the Apache License 2.0 (see [`brand/README.md`](../../brand/README.md)).
`pnpm --filter @hablalo/web build` also writes `dist/third-party-licenses.md` with the licenses of the bundled dependencies.

## Notes

- Interface texts live in `src/locales/{es,pt,en}.json` (i18next). All three files have the same keys.
- The logo and favicon come from `brand/` at the repository root through the Vite alias `@brand`.
  They are trademarks and are not under the Apache License 2.0 (see `brand/README.md`).
- Fonts are served from this site with `@fontsource` (SIL Open Font License). No external font CDN.

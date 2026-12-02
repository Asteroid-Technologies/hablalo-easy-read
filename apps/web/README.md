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

## Notes

- Interface texts live in `src/locales/{es,pt,en}.json` (i18next). All three files have the same keys.
- The logo and favicon come from `brand/` at the repository root through the Vite alias `@brand`.
  They are trademarks and are not under the Apache License 2.0 (see `brand/README.md`).
- Fonts are served from this site with `@fontsource` (SIL Open Font License). No external font CDN.
- Display preferences and the language are saved in the browser under `localStorage["her-prefs"]`.

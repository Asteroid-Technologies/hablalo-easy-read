# Contributing to Háblalo Easy Read

Thanks for helping make written information easier to read for everyone.
By taking part you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Before you start

- For a bug or an idea, open an issue with one of the templates first.
- For a security problem, **do not open a public issue**. Follow [`SECURITY.md`](SECURITY.md).
- Never paste real personal texts (health, school, legal) in issues, pull requests or test fixtures. Use made-up examples.

## Requirements

- Node.js 24 (see `.nvmrc`) and pnpm 11 (`packageManager` in `package.json`).
- For the API with real AI: a free Cloudflare account and `npx wrangler login`. Not needed for the tests.
- Copy `apps/api/.dev.vars.example` to `apps/api/.dev.vars` (ignored by git), so the local web can call the local API.

```bash
pnpm install
pnpm dev                                   # web and API
VITE_API_URL= pnpm --filter @hablalo/web dev   # web only, without AI
```

## Project layout

| Path            | Package              | Notes                                                                                            |
| --------------- | -------------------- | ------------------------------------------------------------------------------------------------ |
| `packages/core` | `@hablalo/easy-read` | No UI and no runtime globals (`document`, `window`, `process`…). External services are injected. |
| `apps/api`      | `@hablalo/api`       | Cloudflare Worker with Hono. The only place that calls the AI.                                   |
| `apps/web`      | `@hablalo/web`       | React + Vite. One `.css` file next to each component, variables from `styles/tokens.css`.        |

See [`docs/architecture.md`](docs/architecture.md) and the decision records in [`docs/adr/`](docs/adr/).
Follow the code that already exists: find the most similar file and copy its shape.

## Checks

GitHub Actions (`.github/workflows/ci.yml`) runs these checks. Run them before opening a pull request:

```bash
pnpm lint
pnpm format:check            # fix with: pnpm exec prettier --write <files>
pnpm typecheck
pnpm test
pnpm build
pnpm e2e                     # first time: pnpm --filter @hablalo/web e2e:install
```

- Add or update Vitest tests in the `test/` folder of the package you change.
- If you change something visible, add or update the Playwright test in `apps/web/e2e/`. The network is always mocked: no real AI and no real ARASAAC.
- Versions are pinned. Do not add a dependency without talking about it in an issue first.

## Languages and easy read

- Interface texts live in `apps/web/src/locales/{es,pt,en}.json`. **All three files must have the same keys** (a test checks it). No visible text written in the code.
- Spanish uses _voseo_ (as in Argentina): "Escribí", "Tocá", "Mirá".
- Write in easy read: short sentences, common words, one idea per sentence.

## Accessibility

Accessibility is a requirement, not an extra:

- Semantic HTML, correct `aria-*`, visible focus, everything usable with the keyboard.
- Check the light, dark and high contrast themes, and widths of 390 px and 1280 px.
- The e2e tests run axe-core on the main states. Do not add exceptions in `apps/web/e2e/a11y/exceptions.ts` without a reason and an approval.
- Use relative units so the text size setting works. Respect `prefers-reduced-motion` and `forced-colors`.
- When you can, try it with a screen reader (NVDA, VoiceOver, TalkBack).

## Privacy and security

- The texts users write are private. Never store, log or return them in errors. The API has no logger and ESLint forbids `console`.
- No CDNs and no third-party requests besides the simplify API and ARASAAC. Fonts and the PDF.js worker are served from the site.
- Never commit `.env`, `.env.*`, `.dev.vars` or any key or token. Only `apps/api/.dev.vars.example`, which has no secrets.
- The CI runs [gitleaks](https://github.com/gitleaks/gitleaks) on the whole history.

## Licenses

- Contributions are accepted under the [Apache License 2.0](LICENSE).
- If you add a dependency, an icon, a font or any third-party asset, add its notice to [`NOTICE`](NOTICE) in the same pull request.
- Do not add ARASAAC pictograms to the repository. They are loaded live (see `NOTICE`).
- The Háblalo logo and name are not under the Apache License 2.0 (see [`brand/README.md`](brand/README.md)).

## Commits and pull requests

- Commit messages start with the area: `apps/web: …`, `apps/api: …`, `fix/CI: …`, `chore: …`.
- Keep pull requests small and focused. Fill in the checklist of the template.
- Add a line to the `[Unreleased]` section of [`CHANGELOG.md`](CHANGELOG.md) when the change matters to users.

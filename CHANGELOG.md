# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
The project does not publish versions yet; every change is listed under `[Unreleased]`.

## [Unreleased]

### Added

- **Monorepo base:** pnpm workspace with `apps/*` and `packages/*`, strict TypeScript, ESLint and Prettier, Node.js 24 and pnpm 11.
- **Toolkit (`packages/core`, `@hablalo/easy-read`):** easy-read prompt for Spanish, Portuguese and English with two levels,
  AI answer parser, `basicSimplify` fallback, ARASAAC pictogram finder with injected `fetch`, HTML and JSON render, Zod schemas and error codes.
- **API (`apps/api`):** Cloudflare Worker with Hono and `POST /api/simplify`, Workers AI through a binding (no API keys),
  CORS and origin check, rate limit by hashed IP, 64 KB body limit and typed error codes. No storage and no logs of texts.
- **Web (`apps/web`):** React + Vite page with search, results with pictograms, "Simple" and "Very simple" levels,
  manual examples that never call the API, fallback to the basic version with a warning when the AI fails,
  PDF and TXT reading in the browser, dictation, read aloud, full-screen cards, printing,
  accessibility panel (text size, high contrast, dark mode, easier-to-read font, voice speed) and interface in es, pt and en.
- **Quality and CI:** Vitest unit tests in every package, Playwright end-to-end tests with mocked network and axe-core checks,
  GitLab CI with lint, format check, typecheck, tests, build, gitleaks and Chromium e2e at 390 and 1280 px.
- **Deployment:** one Cloudflare Worker serves the web (Static Assets) and the API, deployed by Workers Builds from `main`.
  CORS only allows the Worker's own origin by default. Provisional demo of the web on Vercel, without AI.
- **Security headers:** Content Security Policy and other headers for the web in `apps/web/public/_headers`; Zod runs in `jitless` mode.
- **Open source release:** bilingual README, Apache License 2.0 text, updated `NOTICE`, contributing guide, security policy,
  code of conduct, this changelog, GitHub issue and pull request templates, and documentation in `docs/`
  (architecture, API, decision records, deployment).

### Changed

- CI installs pnpm directly instead of using Corepack.
- `NOTICE`: the copyright holder is Asteroid Technologies.

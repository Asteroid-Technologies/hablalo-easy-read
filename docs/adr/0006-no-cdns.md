# 0006. No CDNs: fonts and PDF.js served from the site

- Status: Accepted
- Date: 2026-12-02

## Context

Loading fonts or scripts from a CDN sends the reader's IP and visited page to a third party, and adds a point of failure.

## Decision

- Fonts (Atkinson Hyperlegible, Lexend, Montserrat) come from `@fontsource` packages and are bundled by Vite.
- PDF.js (`pdfjs-dist`) is loaded on demand in its own chunk, and its worker is served from the same site.
  No CMaps, standard fonts or WebAssembly files are requested.
- The e2e network guard fails any test that requests an origin other than the site, the API or ARASAAC.

## Consequences

- Better privacy and offline-friendly builds.
- The build is larger, and font or PDF.js updates come with dependency updates.
- Every bundled third-party asset must be listed in `NOTICE`.

## Alternatives considered

- Google Fonts and cdnjs, as in the first prototype: rejected for privacy.

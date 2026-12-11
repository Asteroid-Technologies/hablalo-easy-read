# 0005. ARASAAC pictograms loaded live, not redistributed

- Status: Accepted
- Date: 2026-12-02

## Context

ARASAAC pictograms (author Sergio Palao, owner Government of Aragón) are the reference set for easy read in Spanish,
but they are licensed under CC BY-NC-SA, which is not compatible with redistributing them under the Apache License 2.0.

## Decision

- The browser searches and loads pictograms directly from `api.arasaac.org` and `static.arasaac.org` when it needs them.
- No ARASAAC pictogram is stored in the repository or in the build.
- The page footer always shows the attribution, and `NOTICE` explains the license.
- Tests use synthetic pictograms; only the optional `e2e:live` test uses the real service.
- The project draws a few of its own icons (for example calendar, closed school) in `apps/web/src/icons/`.

## Consequences

- The code stays under Apache-2.0 without mixing licenses.
- The page depends on the ARASAAC service. If it fails, each word shows its first letter instead of a pictogram.
- Commercial users must check the ARASAAC license themselves.

## Alternatives considered

- Bundling a pictogram set: license conflict and a much larger repository.

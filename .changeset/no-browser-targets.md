---
"@shivaedev/quality": minor
---

### Breaking

- Quality no longer reads `browserslist` from a `package.json` or a `.browserslistrc`. CSS in every app is checked against the shared Baseline default. An app that needs a feature outside it registers an exception for `biome/lint/suspicious/useBaseline` in `quality.config.ts`.

### Changed

- `browserslist` and `@mdn/browser-compat-data` (21 MB) are no longer installed with Quality.

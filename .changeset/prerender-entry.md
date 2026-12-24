---
"@shivaedev/quality": patch
---

### Fixed

- `code/unused` knows that the build finds `src/client/prerender.ts` by its path. Delete that file from `entries` in your `quality.config.ts`.

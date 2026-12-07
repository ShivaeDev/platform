---
"@shivaedev/test-story": patch
---

### Fixed

- `@shivaedev/test-story`: a `domPage` counts only requests to the page's own origin as pending. Server work in a DOM story shares the global fetch, so a job's request to a held fake provider no longer keeps the page's `settle()` waiting.

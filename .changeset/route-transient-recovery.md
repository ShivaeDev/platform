---
"@shivaedev/react": patch
---

### Changed

- `@shivaedev/react`: a route whose loader fails with a transient failure (`ServiceUnavailable`, `AuthUnavailable` or `TooManyRequests`, as `isTransientFailure` decides) now retries on its own instead of waiting for Retry. The first retry comes after about a second, and each further failure in a row doubles the wait up to 30 seconds. The browser coming back online or the page becoming visible again retries at once. Other route failures keep their failure screen until Retry.

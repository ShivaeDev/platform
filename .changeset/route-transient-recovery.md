---
"@shivaedev/react": patch
---

### Changed

- `@shivaedev/react`: a route that spreads a `queryRoute` and whose query fails with a transient failure (`ServiceUnavailable`, `AuthUnavailable` or `TooManyRequests`, as `isTransientFailure` decides) now recovers on its own instead of waiting for Retry. Its failure screen holds the route's query, so the query's live retry reads again on its capped backoff and at once when the browser comes back online or the page becomes visible, and the loader runs again once the query answers. Other route failures keep their failure screen until Retry.

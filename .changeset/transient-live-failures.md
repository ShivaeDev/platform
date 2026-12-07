---
"@shivaedev/errors": minor
"@shivaedev/contract": patch
---

### Added

- `@shivaedev/errors`: `TransientFailure` and `isTransientFailure` in `taxonomy.ts` mark `AuthUnavailable`, `ServiceUnavailable` and `TooManyRequests` as failures that the same request may outlive, so a client may ask again on its own.

### Changed

- `@shivaedev/contract`: a live query whose subscription the server answers with a transient failure still shows it as `failed`, but now subscribes again with capped exponential backoff, and at once when the browser comes online or the page becomes visible. When the service answers again, it shows the current value without Retry. Other typed failures still settle until a reflected command or a refresh.

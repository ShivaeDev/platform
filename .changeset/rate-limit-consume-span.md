---
"@shivaedev/rate-limit": minor
---

### Added

- `@shivaedev/rate-limit`: `tooManyRequests(key, retryAt)` from `@shivaedev/rate-limit/Store.ts` builds the `TooManyRequests` refusal the built-in stores return, so a custom store can refuse with the same message.

### Changed

- `@shivaedev/rate-limit`: both built-in stores trace `consume` as `RateLimit.consume`. The memory store's span was `MemoryStore.consume`, and the PostgreSQL store had no span of its own; update dashboards and alerts that match `MemoryStore.consume`.

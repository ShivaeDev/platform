---
"@shivaedev/http": minor
---

### Added

- `@shivaedev/http`: `makeReadClient` takes `capacity` and `timeToLive` as an optional pair. Without them every `get` reaches the outside API, for answers that must not be reused.
- `@shivaedev/http`: the read client's `send(request)` sends any native `HttpClientRequest`, such as an OAuth token refresh or a write, through the same status check, bounded JSON read, timeout, request log and circuit breaker, and never caches it.
- `@shivaedev/http`: `ReadClientError` carries `retryAfter`, the instant from a rate-limited answer's `Retry-After` header.

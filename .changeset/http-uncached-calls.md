---
"@shivaedev/http": minor
---

### Added

- `@shivaedev/http`: `makeReadClient` takes `capacity` and `timeToLive` as an optional pair. Without them every `get` reaches the outside API, for answers that must not be reused.
- `@shivaedev/http`: the read client's `send(request)` sends any native `HttpClientRequest`, such as an OAuth token refresh or a write, through the same status check, bounded JSON read, timeout, request log and circuit breaker, and never caches it.
- `@shivaedev/http`: `ReadClientError` carries `retryAfter`, the instant from a rate-limited answer's `Retry-After` header.
- `@shivaedev/http`: the read client's `query(request)` caches any native `HttpClientRequest` by its method, URL, query parameters, headers and body, for searches that take their criteria as a POST body. `get(url)` uses the same cache.
- `@shivaedev/http`: `makeReadClient` takes `notFound: "none"`, which answers every call with an `Option` and caches an HTTP 404 as `Option.none()`. The circuit breaker counts that 404 as a success.
- `@shivaedev/http`: `readClient.ts` exports the `ReadClient` interface.

---
"@shivaedev/http": minor
---

### Added

- `makeReadClient` guards its reads with the `CircuitBreaker` from `effect/persistence` it finds in the Effect environment, keyed by the source name. Timed-out reads and 408, 500, 502, 503 or 504 answers count as failures, and a rejected read fails with the new `ReadClientError` reason `circuit-open` without sending a request, or `circuit-store` when a breaker built with `onStoreError: "fail"` cannot reach its store. A client built without a breaker in its environment behaves as before.

### Changed

- `parseRetryAfter` and `RemoteRateLimited.retryAfter` parse the header with Effect's `Headers.parseRetryAfter`, so RFC 850 and asctime HTTP dates are now read too.
- `paginate` reads `Link` headers with Effect's `Headers.parseLink`.

### Breaking

- `@shivaedev/http/nextLink.ts` is removed. Read a next link with Effect's parser instead: `Headers.parseLink(header).find(({ rel }) => rel.includes("next"))?.target`, or `HttpClientResponse.link(response, "next")` from `effect/http` for a URL resolved against the response.

---
"@shivaedev/github": minor
"@shivaedev/http": minor
---

### Breaking

- `@shivaedev/http`: `makeApiClient` from `apiClient.ts` replaces `makeReadClient` from `readClient.ts` as the one client for outside JSON APIs. It has two calls: `read(url | request)` asks the API for something and answers with an `Option`, where an HTTP 404 is `Option.none()`; `write(request)` changes something at the API, is never cached and fails on an HTTP 404 like any other status. Replace `get(url)` and `query(request)` with `read`, which now always returns an `Option`, and `send(request)` with `write` for writes and token refreshes or with `read` for a GET.
- `@shivaedev/http`: the `notFound` option is gone, since every `read` answers a 404 with `Option.none()`; drop `notFound: "none"` and keep the `Option` handling, and for a read that used to fail on 404, handle `Option.none()` where it treated the `status` 404 failure.
- `@shivaedev/http`: `cacheFor: Duration` replaces `capacity` and `timeToLive`. The cache holds at most 256 answers; replace `{ capacity, timeToLive }` with `{ cacheFor: timeToLive }`.
- `@shivaedev/http`: `timeout` is optional and defaults to 30 seconds; drop `timeout: "30 seconds"`.
- `@shivaedev/http`: `ReadClient`, `ReadClientError`, `ReadClientFailure` and `ReadClientOptions` are renamed `ApiClient`, `ApiClientError`, `ApiClientFailure` and `ApiClientOptions`, and the failure's tag is `ApiClientError`; update imports and `Effect.catchTag("ReadClientError", …)`.
- `@shivaedev/github`: `exchangeTimeout` from `exchangeTimeout.ts` is removed; use `withinExchangeBudget` from `@shivaedev/http/withinExchangeBudget.ts`, with `DEFAULT_EXCHANGE_BUDGET` for the same thirty seconds.

### Added

- `@shivaedev/http`: `withinExchangeBudget(duration, onTimeout)` from `withinExchangeBudget.ts` bounds an exchange the way the API client does, for an integration that keeps its own request stack, and `DEFAULT_EXCHANGE_BUDGET` is the client's thirty-second default.

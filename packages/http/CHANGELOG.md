# Changelog

## 0.30.1 - 2027-01-02

### Changed

- Update `@shivaedev/errors` from 0.26.5 to 0.26.6.

## 0.30.0 - 2027-01-01

### Breaking

- `server/adapters/trustedProxy.ts` is now `server/trustedProxy.ts`. `proxyAddresses`, `proxyMatches` and `ipAddress` are gone. Ask `trustedProxyPeer(trustedProxy)` from the new file whether an address is a trusted proxy, and `ipFromString` from `effect/net/NetAddress` whether a text is an address.

## 0.29.1 - 2027-01-01

### Changed

- Update `@shivaedev/errors` from 0.26.3 to 0.26.4.

## 0.29.0 - 2027-01-01

### Added

- `visitorAddress` says where a call comes from, in an operation as in a route, so a rate limit works for people without an account: `yield* rateLimit({ key: `party.answer:${yield* visitorAddress}`, per: 20, window: "1 hour" })`. With one key for everybody, a single stranger could lock all others out. A household with IPv6 counts as one address.

## 0.28.0 - 2027-01-01

### Added

- `agentRoute(agent)` makes a handler of an agent of `effect/ai`: `httpRoute("POST", "/api/help", "signedIn", agentRoute(agent))`. A tool finds who asks in `SessionUser`.

## 0.27.1 - 2026-12-31

### Changed

- Update `@shivaedev/errors` from 0.26.2 to 0.26.3.

## 0.27.0 - 2026-12-31

### Added

- Log one error when an outside API has been down for more than 15 minutes, so it stands on the Errors page and in its mail. Before, every call only logged a warning.

## 0.26.3 - 2026-12-31

### Changed

- Update `@shivaedev/errors` from 0.26.1 to 0.26.2.

## 0.26.2 - 2026-12-31

### Changed

- Align published dependency requirements with the workspace.

## 0.26.1 - 2026-12-31

### Changed

- Update `@shivaedev/errors` from 0.25.2 to 0.26.0.

## 0.26.0 - 2026-12-26

### Added

- Read an answer that is not JSON with `readBytes` of an API client.

## 0.25.0 - 2026-12-25

### Breaking

- `makeApiClient` makes one client for the whole API, and each call names the Schema of its answer. Move `schema` from the options into the calls: `makeApiClient({ source, bodyLimit })`, then `client.read(request, Food)` and `client.write(request, Food)`. `send(request)` stays as it is, and a client that only sends needs no schema. Clients that differed only in their schema become one; give it the largest `bodyLimit` of them. With `cacheFor`, keep the schema in a constant, because an answer is kept per request and schema. The type is now `ApiClient<TError>`, and a schema whose decoding needs an Effect service is no longer accepted.

## 0.24.0 - 2026-12-25

### Added

- `ApiClientError` has a `message` with the source, the status or reason and the start of the answer, and `isRetryable`. The errors of `filterStatus` have `isRetryable` too.

### Breaking

- An operation that fails with `ApiClientError`, or with an error of `filterStatus` such as `RemoteHttpError`, no longer sends it to the browser, with its status and the start of the API's answer. A timeout, a lost connection, an open circuit breaker, 429 and 5xx are `ServiceUnavailable`, and a query asks again by itself. Everything else is an unexpected error on the Errors page. Run `generate`, and delete the `failures` entries for these errors on your screens. You can also delete a `mapError` or `catchTag` in an operation that only turned `ApiClientError` into `ServiceUnavailable`, unless its message tells the person something that the app's one text does not. One that does something else keeps working.

## 0.23.0 - 2026-12-24

### Added

- `reportRefusedKey(client, { service, setting })` from `reportRefusedKey.ts` logs an error when an outside service answers your app's own key with 401, 402 or 403, and names the service and the setting to renew. Every call still ends as before.

## 0.22.2 - 2026-12-24

### Changed

- Update `@shivaedev/errors` from 0.25.0 to 0.25.1.

## 0.22.1 - 2026-12-24

### Changed

- Update `@shivaedev/errors` from 0.24.0 to 0.25.0.

## 0.22.0 - 2026-12-23

### Breaking

- the module `errorBody.ts` is gone. Pass `errorSchema` to `makeApiClient`, `filterStatus` or `checkStatus`.

## 0.21.1 - 2026-12-23

### Changed

- Update `@shivaedev/errors` from 0.23.0 to 0.23.1.

## 0.21.0 - 2026-12-22

### Changed

- a body reads as empty when the response has none, instead of by its status and method. A HEAD or HTTP 304 answer whose `Content-Length` is over the limit now fails with `ResponseBodyTooLarge`.

### Breaking

- `makeApiClient` no longer takes `privatePath`. Remove it. The request log of every client now shows a path segment that looks like an id as `:id`, and the application host masks the same segments in the spans it exports. An id that the outside API repeats in its own error text stays in `bodyExcerpt` and `errorBody`.
- `ApiClientError` no longer has the reason `"circuit-store"`. A breaker that refuses a call gives `"circuit-open"`, whatever made it refuse.
- `withinExchangeBudget` is gone. Write `Effect.timeoutOrElse({ duration, orElse: () => Effect.fail(...) })`. `DEFAULT_EXCHANGE_BUDGET` now comes from `@shivaedev/http/defaults.ts` and is the text `"30 seconds"`, which every Effect duration option takes.
- `paginate.ts` is gone, because only `@shivaedev/github` used it. For another API, follow its `Link` header with Effect's `Headers.parseLink` and `Stream.unfold`, and check that the next address has the same origin.

## 0.20.0 - 2026-12-22

### Breaking

- `InvalidBodyLimit` is gone, and `ApiClientError` no longer has the reason `"invalid-limit"`. A body limit is a number you write in your own code, so nothing checks it when a response arrives; `NaN` and `Infinity` now mean no limit. Remove the handling of both.

## 0.19.0 - 2026-12-22

### Breaking

- `server/adapters/proxyRanges.ts` is gone. `proxyAddresses` from `server/adapters/trustedProxy.ts` turns the same list into Node's `BlockList`, which matches IPv4-mapped addresses by itself.

## 0.18.1 - 2026-12-22

### Changed

- Align published dependency requirements with the workspace.

## 0.18.0 - 2026-12-21

### Added

- `ApiClient.send(request)` sends a command whose answer carries nothing beyond its status. It ignores the answer's body, fails on a redirect instead of following it, and keeps the client's time budget, `ApiClientError` failures, request log and circuit breaker.

## 0.17.0 - 2026-12-21

### Added

- `makeApiClient({ privatePath: true })` keeps a client's paths out of its span, its request log and its status failures, which show the path as `/REDACTED`. The failure's `bodyExcerpt` loses the path and each of its ids, also decoded; the error body is parsed from the excerpt, scrubbed in its keys, strings and numeric ids, and then decoded, and is left out when it no longer decodes, so the client still fails with its typed `ApiClientError`. Its span keeps the status, carries the trace context and follows Effect's client switches: `References.TracerEnabled`, `Tracer.DisablePropagation` and `HttpClient.TracerDisabledWhen` turn off the span and the trace headers, and `HttpClient.TracerPropagationEnabled` only the headers.

## 0.16.3 - 2026-12-13

### Changed

- Update `@shivaedev/errors` from 0.21.0 to 0.21.1.

## 0.16.2 - 2026-12-09

### Changed

- Update `@shivaedev/errors` from 0.20.0 to 0.21.0.

## 0.16.1 - 2026-12-08

### Changed

- Update `@shivaedev/errors` from 0.19.0 to 0.20.0.

## 0.16.0 - 2026-12-08

### Added

- `fetchRoute` from `@shivaedev/http/server/fetchRoute.ts` serves a Fetch API handler `(request, client) => Effect<Response>` as a native route. It reads the body through `readBoundedBody`, resolves the client address with `HostClientAddress` from `@shivaedev/http/server/HostClientAddress.ts` (service id `@shivaedev/http/HostClientAddress`), and aborts `request.signal` when the route is interrupted. `clientAddress` and `clientIpHeaderConfig` from `server/clientAddress.ts`, `TrustedProxy`, `proxyAddresses`, `proxyMatches` and `ipAddress` from `server/adapters/trustedProxy.ts`, and `proxyRanges` and `addProxyAddress` from `server/adapters/proxyRanges.ts` live beside it.

## 0.15.0 - 2026-12-08

### Added

- `withinExchangeBudget(duration, onTimeout)` from `withinExchangeBudget.ts` bounds an exchange the way the API client does, for an integration that keeps its own request stack, and `DEFAULT_EXCHANGE_BUDGET` is the client's thirty-second default.

### Breaking

- `makeApiClient` from `apiClient.ts` replaces `makeReadClient` from `readClient.ts` as the one client for outside JSON APIs. It has two calls: `read(url | request)` asks the API for something and answers with an `Option`, where an HTTP 404 is `Option.none()`; `write(request)` changes something at the API, is never cached and fails on an HTTP 404 like any other status. Replace `get(url)` and `query(request)` with `read`, which now always returns an `Option`, and `send(request)` with `write` for writes and token refreshes or with `read` for a GET.
- the `notFound` option is gone, since every `read` answers a 404 with `Option.none()`; drop `notFound: "none"` and keep the `Option` handling, and for a read that used to fail on 404, handle `Option.none()` where it treated the `status` 404 failure.
- `cacheFor: Duration` replaces `capacity` and `timeToLive`. The cache holds at most 256 answers; replace `{ capacity, timeToLive }` with `{ cacheFor: timeToLive }`.
- `timeout` is optional and defaults to 30 seconds; drop `timeout: "30 seconds"`.
- `ReadClient`, `ReadClientError`, `ReadClientFailure` and `ReadClientOptions` are renamed `ApiClient`, `ApiClientError`, `ApiClientFailure` and `ApiClientOptions`, and the failure's tag is `ApiClientError`; update imports and `Effect.catchTag("ReadClientError", …)`.

## 0.14.0 - 2026-12-07

### Added

- `checkStatus` and `filterStatus` take a `url` option, the label a status failure records in place of the request's origin and path.
- `checkStatus(response, options)` and `filterStatus(client, options)` take `errorSchema`, as the read client does: a status failure whose excerpt decodes through it carries `errorBody`. `excerptBytes` sets the excerpt size, 2048 bytes by default.

## 0.13.0 - 2026-12-07

### Added

- `checkStatus` fails a 403 response as the typed `RemoteForbidden`, which carries the same bounded, redacted excerpt as the other status failures and belongs to the `isRemoteStatusError` union, so a read client reports it as a `status` failure.

### Breaking

- a 403 response no longer fails as `RemoteHttpError`. Callers that caught `RemoteHttpError` and checked for status 403 should catch `RemoteForbidden` by its tag instead.

## 0.12.0 - 2026-12-07

### Added

- `makeReadClient` takes `errorSchema`. A status failure then carries `errorBody`, typed by that schema and decoded from the failure's bounded, redacted `bodyExcerpt`, so a caller can act on an answer such as an OAuth `invalid_grant` without parsing excerpt text. `ReadClientFailure<TError>` names the failure type.

## 0.11.0 - 2026-12-07

### Added

- `makeReadClient` takes `capacity` and `timeToLive` as an optional pair. Without them every `get` reaches the outside API, for answers that must not be reused.
- the read client's `send(request)` sends any native `HttpClientRequest`, such as an OAuth token refresh or a write, through the same status check, bounded JSON read, timeout, request log and circuit breaker, and never caches it.
- `ReadClientError` carries `retryAfter`, the instant from a rate-limited answer's `Retry-After` header.
- the read client's `query(request)` caches any native `HttpClientRequest` by its method, URL, query parameters, headers and body, for searches that take their criteria as a POST body. `get(url)` uses the same cache.
- `makeReadClient` takes `notFound: "none"`, which answers every call with an `Option` and caches an HTTP 404 as `Option.none()`. The circuit breaker counts that 404 as a success.
- `readClient.ts` exports the `ReadClient` interface.

### Changed

- `RequestBodyTooLarge` answers 413 with a problem body naming the byte limit.

## 0.10.1 - 2026-12-07

### Changed

- Update `@shivaedev/errors` from 0.15.1 to 0.16.0.

## 0.10.0 - 2026-12-07

### Added

- `makeReadClient` guards its reads with the `CircuitBreaker` from `effect/persistence` it finds in the Effect environment, keyed by the source name. Timed-out reads and 408, 500, 502, 503 or 504 answers count as failures, and a rejected read fails with the new `ReadClientError` reason `circuit-open` without sending a request, or `circuit-store` when a breaker built with `onStoreError: "fail"` cannot reach its store. A client built without a breaker in its environment behaves as before.

### Changed

- `parseRetryAfter` and `RemoteRateLimited.retryAfter` parse the header with Effect's `Headers.parseRetryAfter`, so RFC 850 and asctime HTTP dates are now read too.
- `paginate` reads `Link` headers with Effect's `Headers.parseLink`.

### Breaking

- `@shivaedev/http/nextLink.ts` is removed. Read a next link with Effect's parser instead: `Headers.parseLink(header).find(({ rel }) => rel.includes("next"))?.target`, or `HttpClientResponse.link(response, "next")` from `effect/http` for a URL resolved against the response.

## 0.9.4 - 2026-12-06

### Changed

- Align published dependency requirements with the workspace.

## 0.9.3 - 2026-11-21

### Changed

- Update `@shivaedev/errors` from 0.14.1 to 0.15.0.

## 0.9.2 - 2026-11-20

### Changed

- Update `@shivaedev/errors` from 0.14.0 to 0.14.1.

## 0.9.1 - 2026-11-20

### Fixed

- the `bodyExcerpt` and `message` of a status failure mask secrets in JSON escaped inside the remote's error body, such as `{"error":"{\"access_token\":\"…\"}"}`, which they previously carried in plain text.

## 0.9.0 - 2026-11-20

### Added

- `filterStatus` and `checkStatus` failures (`RemoteUnauthorized`, `RemoteNotFound`, `RemoteGone`, `RemoteRateLimited`, `RemoteHttpError`) carry an optional `bodyExcerpt`: at most the first 2048 bytes of the error response's text, with whitespace collapsed and secrets masked by `@shivaedev/errors` redaction. Empty, binary, failing or unfinished bodies (one second on Effect's clock) leave it out, and the status failure is still reported.
- `ReadClientError` with reason `status` carries the same `bodyExcerpt`.

### Changed

- Require Effect 4.1.4 and its matching platform packages.
- Every status failure's `message` now reads `HTTP <status>: <method> <host><path>`, followed by `: <excerpt>` when there is one; previously only `RemoteHttpError` had a message.
- A status failure now reads up to 2048 bytes of the error body, for up to one second, before failing, instead of discarding the body unread.
- `@shivaedev/http` now depends on `@shivaedev/errors`.

## 0.8.2 - 2026-11-11

### Changed

- Align published dependency requirements with the workspace.

## 0.8.1 - 2026-11-07

### Changed

- Require Effect 4.1.1 and its matching platform packages.

## 0.8.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.7.0 - 2026-11-05

### Added

- Add `makeReadClient` for outside JSON APIs with a request/body timeout, bounded response decoding, a capacity-bounded success-only TTL cache, source-labelled typed failures, and query-redacted request logs and tracing.
- Add `optionalField` to decode malformed outside fields as absent keys while preserving valid values.

## 0.6.1 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.6.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.5.0 - 2026-11-03

### Added

- Export `checkStatus` from `checkStatus.ts` to check an existing response with the same typed failures as `filterStatus`.
- Export `isRemoteStatusError` from `errors.ts` to recognize the shared HTTP status failures.

### Breaking

- in `server/boundedBody.ts`, call `readBoundedBody()` instead of `readBoundedBody(request)`. The reader requires the native `HttpServerRequest.HttpServerRequest` in the Effect environment. Native router handlers already provide it; other callers must use `Effect.provideService(HttpServerRequest.HttpServerRequest, request)`.

## 0.4.0 - 2026-11-02

### Fixed

- Read HEAD responses and statuses 204, 205 and 304 as empty bytes or text; JSON decoding still rejects empty input.
- Limit encoded responses by bytes exposed by the native client stream, without comparing compressed Content-Length to decoded bytes. Fetch exposes decompressed bytes; Node's native HTTP transport exposes encoded bytes.
- Remove userinfo, query strings and fragments from status-error URLs.
- Keep pagination links on the request's origin.
- Release response bodies before returning status or body-size failures, and keep schema failures from holding HTTP connections.
- Release GitHub response bodies on rejection and before refreshing a rejected installation token, so repeated failures do not exhaust the connection pool.

### Breaking

- Bounded response readers reject NaN, infinite and negative limits with the typed `InvalidBodyLimit` error from `errors.ts`. Pass a finite nonnegative byte limit and handle the new failure in the error channel.
- GitHub methods using the bounded response reader also expose `InvalidBodyLimit` from `@shivaedev/http/errors.ts` for invalid byte limits. Supply finite nonnegative limits and handle that failure alongside existing response failures.
- Pagination rejects automatic fetch redirects so custom headers cannot reach another origin. Pass a direct same-origin page URL instead of a redirecting URL; links to later pages must also use direct URLs. Other fetch options in the current Effect context are preserved. Use a client without redirect-following middleware.
- GitHub listing methods inherit the redirect restriction. List the repository's current API path instead of an endpoint that redirects after a rename or transfer.

## 0.3.1 - 2026-10-31

### Fixed

- Include `CHANGELOG.md` in published package contents so release notes are available in `node_modules`.
- Release checks reject published package `files` lists that omit `CHANGELOG.md`, naming the package and how to include it.
- `RemoteHttpError` carries a readable message naming the status, method, host and path without query strings, headers or bodies.
- Failed jobs record the error message or a summary of its fields with sensitive values redacted, beside the error tag.

## 0.3.0 - 2026-10-30

### Breaking

- Request body reads fail with HTTP 413 before reading when Effect's `HttpIncomingMessage.MaxBodySize` is undefined. Provide a finite byte limit through `Effect.provideService(HttpIncomingMessage.MaxBodySize, ByteSize.bytes(limit))` when mounting native routes or webhook routes outside `appHost`.
- `RequestBodyTooLarge` is a Schema tagged error carrying a numeric `limit` in bytes, with `0` for an unconfigured limit. Replace bigint comparisons with number comparisons and obtain request context separately; the error no longer carries `request` or its headers.

## 0.2.0 - 2026-10-30

### Changed

- Require the Effect 4.0.6 stack.

### Fixed

- Publish committed SQL invalidations immediately for their owning database, including when another database has an open transaction.

### Breaking

- `@shivaedev/sql`: migration-body SQL failures now propagate as native typed `MigrationError` failures. Handle them with `Effect.catchTag("MigrationError", ...)` instead of defect recovery; migration-body defects remain defects.
- `@shivaedev/http`: bounded request-body reads use the native reader and its connection cleanup. Do not assume a rejected upload can drain an arbitrarily large unread body and reuse its connection; allow the HTTP client to open a new connection. The optional Node platform peer is no longer required by this package.

## 0.1.1 - 2026-10-29

### Fixed

- The application host constructs services, handlers and routes before listening, so startup connections are refused until requests can be answered.
- Server and HTTP modules import Node platform modules directly to avoid loading Redis during startup.
- Generated apps import Node platform modules directly, and deployment stories allow enough time for their sequential cold processes without a fixed timeout on each startup health probe.

## 0.1.0 - 2026-10-27

### Added

- First release of `@shivaedev/http`: typed status failures (`filterStatus.ts`, `errors.ts`), link pagination (`paginate.ts`) and bounded response bodies (`body.ts`) for Effect's HTTP client, and bounded request bodies for native Node routes (`server/boundedBody.ts`).

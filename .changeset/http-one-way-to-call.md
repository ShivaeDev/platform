---
"@shivaedev/errors": minor
"@shivaedev/github": minor
"@shivaedev/http": minor
"@shivaedev/discord": patch
"@shivaedev/server": patch
"@shivaedev/agent-opencode": patch
---

### Breaking

- `@shivaedev/http`: `makeApiClient` no longer takes `privatePath`. Remove it. The request log of every client now shows a path segment that looks like an id as `:id`, and the application host masks the same segments in the spans it exports. An id that the outside API repeats in its own error text stays in `bodyExcerpt` and `errorBody`.
- `@shivaedev/http`: `ApiClientError` no longer has the reason `"circuit-store"`. A breaker that refuses a call gives `"circuit-open"`, whatever made it refuse.
- `@shivaedev/http`: `withinExchangeBudget` is gone. Write `Effect.timeoutOrElse({ duration, orElse: () => Effect.fail(...) })`. `DEFAULT_EXCHANGE_BUDGET` now comes from `@shivaedev/http/defaults.ts` and is the text `"30 seconds"`, which every Effect duration option takes.
- `@shivaedev/http`: `paginate.ts` is gone, because only `@shivaedev/github` used it. For another API, follow its `Link` header with Effect's `Headers.parseLink` and `Stream.unfold`, and check that the next address has the same origin.
- `@shivaedev/github`: import `PaginationLinkError` from `@shivaedev/github/errors.ts` instead of `@shivaedev/http/errors.ts`.
- `@shivaedev/errors`: `isIdentifierSegment` is no longer exported. Use `maskedPath`.

### Changed

- `@shivaedev/http`: a body reads as empty when the response has none, instead of by its status and method. A HEAD or HTTP 304 answer whose `Content-Length` is over the limit now fails with `ResponseBodyTooLarge`.
- `@shivaedev/discord`: use Effect's own timeout in place of the helper removed from `@shivaedev/http`.
- `@shivaedev/server`: use Effect's own timeout in place of the helper removed from `@shivaedev/http`.
- `@shivaedev/agent-opencode`: use Effect's own timeout in place of the helper removed from `@shivaedev/http`.

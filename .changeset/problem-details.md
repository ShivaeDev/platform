---
"@shivaedev/errors": minor
"@shivaedev/http": patch
"@shivaedev/mcp": patch
"@shivaedev/server": patch
"@shivaedev/webhooks": patch
---

### Added

- `@shivaedev/errors`: `problemDetails(failure)` from `problemDetails.ts` turns a taxonomy failure into an RFC 9457 problem for Effect's `ProblemDetails.toResponse`, with the class's status, the status's standard title, a request rejection's message as `detail` and its `field`. A server failure's message and a rate limit's `key` stay out of the problem.
- `@shivaedev/errors`: `PayloadTooLarge` (413) and `UnsupportedMediaType` (415) join the taxonomy as request rejections, with `isPayloadTooLarge` and `isUnsupportedMediaType` guards.

### Breaking

- `@shivaedev/errors`: `RequestRejection` now includes `PayloadTooLarge` and `UnsupportedMediaType`. An exhaustive match over its tags needs cases for both.

### Changed

- `@shivaedev/server`: the host's refusals outside RPC answer with `application/problem+json` bodies instead of empty or plain-text bodies, keeping their statuses: foreign-origin RPC and auth preflights and RPC socket refusals (403), browser error and trace route refusals (400, 401, 403, 413, 415, 429, 503) and an unavailable `/health` (503, still `Cache-Control: no-store`). Session-provider outages carry no detail.
- `@shivaedev/http`: `RequestBodyTooLarge` answers 413 with a problem body naming the byte limit.
- `@shivaedev/webhooks`: refused deliveries (401, 400, 404, 413, 503) answer with problem bodies; `Invalid delivery` is now the problem's `detail` rather than a plain-text body.
- `@shivaedev/mcp`: 401, 403 and 503 refusals answer with problem bodies; a 401 keeps its `WWW-Authenticate` challenge.

---
"@shivaedev/admin": patch
"@shivaedev/errors": minor
"@shivaedev/http": minor
"@shivaedev/identity": minor
"@shivaedev/server": minor
---

### Added

- `@shivaedev/http`: `makeApiClient({ privatePath: true })` keeps a client's paths out of its span, its request log and its status failures, which show the path as `/REDACTED`. The failure's `bodyExcerpt` and `errorBody` lose the path and each of its ids; the error body is decoded before that, so it still decodes. Its span keeps the status, carries the trace context and follows Effect's client switches: `References.TracerEnabled`, `Tracer.DisablePropagation` and `HttpClient.TracerDisabledWhen` turn off the span and the trace headers, and `HttpClient.TracerPropagationEnabled` only the headers.
- `@shivaedev/errors`: `maskedPath` and `maskedAddress` from `maskedPath.ts` show each identifier segment of an address path as `:id`, or a matched route instead of the path; `isIdentifierSegment` tells such a segment, and `replaceWhole` replaces only whole occurrences of a path or segment. A `SensitiveKey` may carry a `maskText` function, added with `withTextMask`, which `redactText` applies to every text it redacts.

### Breaking

- `@shivaedev/identity`: `LastRoleAssigner`'s `userId` is marked sensitive, so a client receives it as `<redacted>`. A client that showed or compared that id uses the id of the user it asked to change instead. An application RPC that declares a public `userId` in an operation that can fail with `LastRoleAssigner` fails at startup with `SensitiveFieldConflict`; mark that field sensitive too.

### Changed

- `@shivaedev/server`: `safeOtlpSerialization` from `safeOtlpSerialization.ts` is now a function of the trusted proxy check that returns the serialization layer, and reads the host's `TraceAddresses`, instead of being that layer itself. Server spans no longer export a `client.address` that is neither loopback nor the trusted proxy.
- `@shivaedev/identity`: the auth route's span no longer records the visitor's address in `auth.rate_limit.address`; `auth.rate_limit.address_source` stays.
- `@shivaedev/admin`: the role change and deletion logs name the changed user as `targetId` instead of `userId`, so a log query that read `userId` reads `targetId`. They keep the role given. `admin.users.changeRole` and `admin.users.delete` mark their `userId` sensitive, as their `LastRoleAssigner` failure's `userId` now is.

### Fixed

- `@shivaedev/server`: every log, error report and span of an RPC shows its payload only as `<redacted>`, while the local developer trace store keeps masking it field by field. Server spans show the matched route, or the path with each identifier masked, in `url.path` and `url.full`, also for pages and requests no route matches. The host records each request's path as it arrives, so a log or child span that repeats it is exported masked, even before the request's own span. Logs and error reports made while serving a request show its path masked, such as an `HttpServerError`'s address. A browser error report's page address, and the addresses and quoted text of browser spans, are masked the same way.
- `@shivaedev/errors`: `redactText` masks the values PostgreSQL quotes in its errors, including ones with quotes and line breaks of their own: an input it cannot read as a type, a number out of range, an impossible date, a malformed array literal and a value that does not fit a date pattern.

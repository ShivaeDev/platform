---
"@shivaedev/admin": patch
"@shivaedev/errors": minor
"@shivaedev/http": minor
"@shivaedev/identity": minor
"@shivaedev/server": minor
---

### Added

- `@shivaedev/http`: `makeApiClient({ privatePath: true })` keeps a client's paths out of its span, its request log and its status failures, which show the path as `/REDACTED`. The failure's `bodyExcerpt` loses the path and each of its ids, also decoded; the error body is parsed from the excerpt, scrubbed in its keys, strings and numeric ids, and then decoded, and is left out when it no longer decodes, so the client still fails with its typed `ApiClientError`. Its span keeps the status, carries the trace context and follows Effect's client switches: `References.TracerEnabled`, `Tracer.DisablePropagation` and `HttpClient.TracerDisabledWhen` turn off the span and the trace headers, and `HttpClient.TracerPropagationEnabled` only the headers.
- `@shivaedev/errors`: `maskedPath` and `maskedAddress` from `maskedPath.ts` show each identifier segment of an address path as `:id`, or a matched route instead of the path; `isIdentifierSegment` tells such a segment, and `replaceWhole` replaces only whole occurrences of a path or segment. A `SensitiveKey` may carry a `maskText` function, added with `withTextMask`, which `redactText` applies to every text it redacts.

### Breaking

- `@shivaedev/identity`: `LastRoleAssigner`'s `userId` is marked sensitive, so a client receives it as `<redacted>`. A client that showed or compared that id uses the id of the user it asked to change instead. An application RPC that declares a public `userId` in an operation that can fail with `LastRoleAssigner` fails at startup with `SensitiveFieldConflict`; mark that field sensitive too.

- `@shivaedev/server`: `safeOtlpSerialization` from `safeOtlpSerialization.ts` is now a function that takes the trusted proxy check and returns the serialization layer. Replace `safeOtlpSerialization` with `safeOtlpSerialization(trustedPeer)`, where `trustedPeer(address)` answers whether an address is the trusted proxy; `() => false` keeps every visitor address out of server spans.

### Changed

- `@shivaedev/server`: server spans no longer export a `client.address` that is neither loopback nor the trusted proxy.
- `@shivaedev/identity`: the auth route's span no longer records the visitor's address in `auth.rate_limit.address`; `auth.rate_limit.address_source` stays.
- `@shivaedev/admin`: the role change and deletion logs name the changed user as `targetId` instead of `userId`, so a log query that read `userId` reads `targetId`. They keep the role given. `admin.users.changeRole` and `admin.users.delete` mark their `userId` sensitive, as their `LastRoleAssigner` failure's `userId` now is.

### Fixed

- `@shivaedev/server`: every log, error report and span of an RPC shows its payload only as `<redacted>`, while the local developer trace store keeps masking it field by field. Server spans show the matched route, or the path with each identifier masked, in `url.path` and `url.full`, also for pages and requests no route matches. Every span, log and error report made while serving a request masks that request's path, raw and decoded, in its name, attributes, events, status and exception events, and masks a request target no URL parser reads whole, so a log, child span or failure that repeats it is exported masked however spans are batched. Address attributes show their ids masked on every span and span event. A browser error report's page address, and the addresses and quoted text of browser spans, are masked the same way.
- `@shivaedev/errors`: `redactText` masks the values PostgreSQL quotes in its errors, including ones with quotes and line breaks of their own: an input it cannot read as a type, a number out of range, an impossible date, a malformed array literal and a value that does not fit a date pattern.

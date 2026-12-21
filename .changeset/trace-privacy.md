---
"@shivaedev/admin": minor
"@shivaedev/errors": minor
"@shivaedev/http": minor
"@shivaedev/identity": minor
"@shivaedev/server": patch
---

### Added

- `@shivaedev/http`: `makeApiClient({ privatePath: true })` keeps a client's paths out of its span, its request log, its status failures and their body excerpts, which show the path as `/REDACTED`; its span keeps the status, carries the trace context and honours Effect's client tracing switches.
- `@shivaedev/errors`: `maskedPath` and `maskedAddress` from `maskedPath.ts` show each identifier segment of an address path as `:id`, or a matched route instead of the path.

### Breaking

- `@shivaedev/identity`: `locale`, `timezone`, the user list's `cursor` and `LastRoleAssigner`'s `userId` are now marked sensitive, so an application RPC that declares a public field of the same name in the same operation fails at startup with `SensitiveFieldConflict`. Rename the application's field or mark it sensitive too.
- `@shivaedev/admin`: the admin operations' `userId` and the Jobs list `cursor` are now marked sensitive, so an application RPC that declares a public field of the same name in the same operation fails at startup with `SensitiveFieldConflict`; rename the field or mark it sensitive too. The role change and deletion logs name the changed user as `targetId` instead of `userId`, so log queries that read `userId` read `targetId`.

### Fixed

- `@shivaedev/server`: an RPC's payload is masked whole on its own span too, not only on the failure log span. Every log and span of an RPC shows its payload only as `<redacted>`. Server spans drop a `client.address` that is neither loopback nor the trusted proxy, and show the matched route, or the path with each identifier masked, in `url.path` and `url.full`, also for pages and requests no route matches, and a browser error report's page address is masked the same way. Quoted text in a browser span event is masked like a browser error report's message, and browser span addresses mask their ids.
- `@shivaedev/errors`: `redactText` masks the values PostgreSQL quotes in its errors, including ones with quotes and line breaks of their own: an input it cannot read as a type, a number out of range, an impossible date, a malformed array literal and a value that does not fit a date pattern.
- `@shivaedev/identity`: the auth route's span no longer records the visitor's address in `auth.rate_limit.address`; `auth.rate_limit.address_source` stays. Account preferences' `locale` and `timezone`, the user list's `cursor` and `LastRoleAssigner`'s `userId` are marked sensitive, so a client receives `LastRoleAssigner` with its `userId` masked.
- `@shivaedev/admin`: the Users page operations' `userId` and the Jobs page's list `cursor` are marked sensitive. The role change and deletion logs name the changed user as `targetId` instead of `userId`.

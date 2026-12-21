---
"@shivaedev/admin": patch
"@shivaedev/errors": minor
"@shivaedev/http": minor
"@shivaedev/identity": patch
"@shivaedev/server": patch
---

### Added

- `@shivaedev/http`: `makeApiClient({ privatePath: true })` keeps a client's paths out of its span, its request log and its status failures, which show the path as `/REDACTED`.
- `@shivaedev/errors`: `maskedPath` and `maskedAddress` from `maskedPath.ts` show each identifier segment of an address path as `:id`, or a matched route instead of the path.

### Fixed

- `@shivaedev/server`: an RPC's payload is masked whole on its own span too, not only on the failure log span. Server spans show the matched route, or the path with each identifier masked, in `url.path` and `url.full`, also for pages and requests no route matches, and a browser error report's page address is masked the same way. Quoted text in a browser span event is masked like a browser error report's message.
- `@shivaedev/errors`: `redactText` masks the value PostgreSQL quotes when it cannot read it as a column's type.
- `@shivaedev/identity`: the auth route's span no longer records the visitor's address in `auth.rate_limit.address`; `auth.rate_limit.address_source` stays. Account preferences' `locale` and `timezone`, the user list's `cursor` and `LastRoleAssigner`'s `userId` are marked sensitive, so a client receives `LastRoleAssigner` with its `userId` masked.
- `@shivaedev/admin`: the Users page operations' `userId` and `role` and the Jobs page's list `cursor` are marked sensitive.

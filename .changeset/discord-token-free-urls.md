---
"@shivaedev/http": minor
"@shivaedev/discord": patch
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/http`: `checkStatus` and `filterStatus` take a `url` option, the label a status failure records in place of the request's origin and path.
- `@shivaedev/test-kits`: the fake Discord answers a webhook execute with `Unknown Webhook` and an interaction callback with `Unknown interaction`.

### Fixed

- `@shivaedev/discord`: status failures and `RemoteRateLimited` no longer carry a webhook or interaction token in `url`, and calls on those paths send no HTTP client span with the token in its URL attributes.

---
"@shivaedev/http": minor
"@shivaedev/github": patch
---

### Added

- `@shivaedev/http`: `checkStatus` fails a 403 response as the typed `RemoteForbidden`, which carries the same bounded, redacted excerpt as the other status failures and belongs to the `isRemoteStatusError` union, so a read client reports it as a `status` failure.

### Breaking

- `@shivaedev/http`: a 403 response no longer fails as `RemoteHttpError`. Callers that caught `RemoteHttpError` and checked for status 403 should catch `RemoteForbidden` by its tag instead.

### Changed

- `@shivaedev/github`: a 403 that is neither a permission refusal, a locked conversation nor a spent budget now fails as `RemoteForbidden` and still keeps GitHub's message excerpt.

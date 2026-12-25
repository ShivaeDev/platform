---
"@shivaedev/create-app": patch
"@shivaedev/errors": patch
"@shivaedev/http": minor
"@shivaedev/identity": patch
"@shivaedev/server": patch
---

### Breaking

- `@shivaedev/http`: An operation that fails with `ApiClientError`, or with an error of `filterStatus` such as `RemoteHttpError`, no longer sends it to the browser, with its status and the start of the API's answer. A timeout, a lost connection, an open circuit breaker, 429 and 5xx are `ServiceUnavailable`, and a query asks again by itself. Everything else is an unexpected error on the Errors page. Run `generate`, and delete the `failures` entries for these errors on your screens. You can also delete a `mapError` or `catchTag` in an operation that only turned `ApiClientError` into `ServiceUnavailable`, unless its message tells the person something that the app's one text does not. One that does something else keeps working.

### Added

- `@shivaedev/http`: `ApiClientError` has a `message` with the source, the status or reason and the start of the answer, and `isRetryable`. The errors of `filterStatus` have `isRetryable` too.

### Changed

- `@shivaedev/errors`: The README says that the person reads the `message` of a `ServiceUnavailable` or `AuthUnavailable` that you raise. It said the opposite.
- `@shivaedev/create-app`: The import of the notes example lets a failed outside call through, because the host answers it.
- `@shivaedev/identity`: The log line of a failed or crashed call has the `userId` of its caller.
- `@shivaedev/server`: The log line of an answer that does not fit its schema has the `userId` of its caller.

---
"@shivaedev/create-app": patch
"@shivaedev/errors": minor
"@shivaedev/http": minor
"@shivaedev/identity": patch
"@shivaedev/server": patch
---

### Breaking

- `@shivaedev/errors`: `ServiceUnavailable` and `AuthUnavailable` that an operation or a tool raises itself reach the person with the app's one text for an outage, `unavailable` in `wording`. Your `message` goes to the log. A text that somebody has to read belongs in a failure of your own.
- `@shivaedev/http`: An operation that fails with `ApiClientError` no longer sends it to the browser, with its status and the start of the API's answer. A timeout, a lost connection, an open circuit breaker, 429 and 5xx are `ServiceUnavailable`, and a query asks again by itself. Everything else is an unexpected error on the Errors page. Run `generate`, and delete the `failures` entry for `ApiClientError` on your screens. You can also delete a `mapError` or `catchTag` in an operation that only turned `ApiClientError` into `ServiceUnavailable`; one that does something else keeps working.

### Added

- `@shivaedev/http`: `ApiClientError` has a `message` with the source, the status or reason and the start of the answer, and `isRetryable`.

### Changed

- `@shivaedev/create-app`: The import of the notes example lets a failed outside call through, because the host answers it.
- `@shivaedev/identity`: The log line of a failed or crashed call has the `userId` of its caller.
- `@shivaedev/server`: The log line of an answer that does not fit its schema has the `userId` of its caller.

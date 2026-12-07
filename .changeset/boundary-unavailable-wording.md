---
"@shivaedev/errors": minor
---

### Added

- `rpcBoundary` and `rpcBoundaryHandlers` accept an `unavailable` message: the `ServiceUnavailable` that answers an undeclared retryable failure, such as a `SqlError` from a lock timeout or a lost connection, carries that application text instead of `The service is unavailable. Try again later.`, with credential-shaped strings redacted and the failure kept off the wire. `message` still words only the unexpected rejection, so an application that relied on it for storage outages before 0.12 moves that text to `unavailable`.
- `infrastructureRejection(failure, message?)` takes the message its `ServiceUnavailable` carries.

---
"@shivaedev/contract": minor
"@shivaedev/server": minor
---

### Breaking

- `@shivaedev/contract`: every operation declared with `query`, `command` or `stream` and its own `rejections` now carries `InternalServerError` and `ServiceUnavailable` in its type, its `error` schema and its `reject` builders, as operations written with `run` already did. Migrate by adding both cases to any exhaustive switch over an operation's failures, removing them from `rejections` where an operation listed them itself, and declaring both in any hand-written client copy of a contract's RPCs.
- `@shivaedev/server`: `appHost` now runs every served handler whose RPC can answer `InternalServerError` inside the RPC boundary from `@shivaedev/errors`, for reads and live `$changes` reruns alike. A defect or undeclared failure in a hand-written `contract()` handler answers `InternalServerError` in the `wording` given to `appModules` instead of reaching the client as a defect with its message, and a retryable one answers `ServiceUnavailable`. Migrate by deleting `rpcBoundaryHandlers` wrapping that only mapped failures; keep it only where a handler must fail with a failure its RPC does not declare, such as a `SqlError`. Wrapping twice changes nothing.

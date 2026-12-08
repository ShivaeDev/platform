---
"@shivaedev/contract": minor
"@shivaedev/errors": minor
---

### Breaking

- `@shivaedev/errors`: word outages in `BoundaryWording`. `rpcBoundary` and `rpcBoundaryHandlers` no longer take `unavailable` or `message`, and `infrastructureRejection` is gone, so the boundary alone builds the `ServiceUnavailable` for a retryable failure. Every boundary reads both texts from `BoundaryWording` in its environment when it answers, so an application words its failures once. Code that called `infrastructureRejection` to test a failure calls `isRetryable(failure)` instead. Migrate the wording by moving the texts to `appModules(modules, { wording: { message, unavailable } })`, or, for a hand-written handler Layer, by providing `Layer.succeed(BoundaryWording, { message, unavailable })` to it.
- `@shivaedev/contract`: `defineModule`, `query` and `command` no longer take `unavailable`; the application's `BoundaryWording` words every module's outages. Migrate by moving a module's or operation's text to `appModules(modules, { wording: { unavailable } })`.

### Added

- `@shivaedev/errors`: `isRetryable(failure)` from `infrastructure.ts` tells whether a failure states `isRetryable` as `true`.

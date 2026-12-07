---
"@shivaedev/contract": minor
"@shivaedev/errors": minor
---

### Breaking

- `@shivaedev/errors`: `rpcBoundary` and `rpcBoundaryHandlers` no longer take `unavailable`. Every boundary reads the outage wording from `BoundaryWording` in its environment when it answers, so an application words its outages once. Migrate by moving the text to `appModules(modules, { wording: { unavailable } })`, or, for a hand-written handler Layer, by providing `Layer.succeed(BoundaryWording, { unavailable })` to it.
- `@shivaedev/contract`: `defineModule`, `query` and `command` no longer take `unavailable`; the application's `BoundaryWording` words every module's outages. Migrate by moving a module's or operation's text to `appModules(modules, { wording: { unavailable } })`.

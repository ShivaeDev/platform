---
"@shivaedev/errors": minor
"@shivaedev/contract": minor
"@shivaedev/server": minor
---

### Added

- `@shivaedev/errors`: `BoundaryWording` in `BoundaryWording.ts`, a `Context.Reference` holding optional `message` and `unavailable`, through which a host words the boundaries it builds for an application.
- `@shivaedev/contract`: `moduleHandlers` words its boundaries' `ServiceUnavailable` and `InternalServerError` messages from `BoundaryWording` when the Layer's environment provides it.
- `@shivaedev/server`: `appModules(modules, { wording })` gives every defined module's boundary the application's own `unavailable` and `message` words, so a retryable failure such as a PostgreSQL serialization failure reaches the client as `ServiceUnavailable` in the application's text.

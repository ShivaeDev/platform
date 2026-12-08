---
"@shivaedev/test-kits": minor
"@shivaedev/skills": patch
---

### Added

- `@shivaedev/test-kits`: `connectionActivity(app)` returns `{ app, activity, sync }`. Pass `sync` as `screenDriver`'s `sync` beside `activity`; the driver's `sync()` then runs `screenSync(connection, registry)` for the connection and registry of the app's latest connect, so a screen kit syncs on another viewer's write without capturing the session's registry. Before the app connects, `sync` completes at once.

### Breaking

- `@shivaedev/test-kits`: `connectionActivity(app)` requires the `clientApp` shape: `connect(session, registry)` must return a connection with the client's `runtime` and `sync`, as `clientApp` and `makeClient` connections do. Pass the `clientApp` itself, or a wrapper whose `connect` takes the session and registry and returns the app's connection.

### Changed

- `@shivaedev/skills`: The story-testing skill passes `connectionActivity`'s `sync` to the same `screenDriver` and forbids capturing the session's registry in the kit.

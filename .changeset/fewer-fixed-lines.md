---
"@shivaedev/create-app": patch
"@shivaedev/quality": minor
"@shivaedev/service": minor
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/test-kits`: `appTestDatabase(app)` also sets the story clock to the present, which Better Auth's sessions need. Remove `clock: Effect.runSync(DateTime.now)` from the kits that spread it. A `clock` that a kit writes after the spread, or that a story passes, still wins.
- `@shivaedev/service`: `defineService` takes a service without `initialize` when it owns no state.

### Changed

- `@shivaedev/create-app`: `create-app resource` writes story kits without a `clock` line.

### Breaking

- `@shivaedev/quality`: `effect/service-definition-assembly` reports `initialize: Effect.void`. Delete the line.
